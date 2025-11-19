import OpenAI from 'openai';
import { PrismaClient } from '@prisma/client';
import { config } from '../config/env';
import { generateMotion, MotionGenerationParams } from './motionService';
import logger from '../utils/logger';
import FormData from 'form-data';
import fetch from 'node-fetch';

const prisma = new PrismaClient();
const openai = new OpenAI({
  apiKey: config.apis.openai.key,
});

// Command parsing prompt template
const COMMAND_PARSING_PROMPT = `You are a command parser for a 3D avatar animation system. 
Convert user commands into structured JSON actions.

Available actions: dance, walk, run, jump, pose, wave, sit, stand, idle
Available styles: hiphop, ballet, salsa, default
Speed: float between 0.5 and 2.0 (default 1.0)
Duration: integer in seconds (default 5)

Examples:
Input: "Dance karo, thoda fast, 8 seconds"
Output: {"action":"dance","style":"hiphop","speed":1.3,"duration":8}

Input: "walk forward slowly"
Output: {"action":"walk","style":"default","speed":0.7,"duration":5}

Input: "hands up pose"
Output: {"action":"pose","style":"default","speed":1.0,"duration":3}

Input: "dance"
Output: {"action":"dance","style":"default","speed":1.0,"duration":5}

Input: "run fast for 10 seconds"
Output: {"action":"run","style":"default","speed":1.5,"duration":10}

Input: "hip hop dance"
Output: {"action":"dance","style":"hiphop","speed":1.0,"duration":5}

Input: "wave hello"
Output: {"action":"wave","style":"default","speed":1.0,"duration":2}

Input: "sit down"
Output: {"action":"sit","style":"default","speed":1.0,"duration":3}

Input: "stand up"
Output: {"action":"stand","style":"default","speed":1.0,"duration":2}

Input: "ballet dance slowly"
Output: {"action":"dance","style":"ballet","speed":0.8,"duration":5}

Always return valid JSON only, no additional text.`;

export async function transcribeAudio(audioBuffer: Buffer): Promise<string> {
  try {
    // OpenAI SDK accepts File objects. In Node.js 18+, File is available globally.
    // Create a File from the buffer
    const file = new File([audioBuffer], 'audio.webm', { type: 'audio/webm' });

    const transcription = await openai.audio.transcriptions.create({
      file: file,
      model: 'whisper-1',
    });

    return transcription.text;
  } catch (error: any) {
    // Fallback: if File is not available, use form-data approach
    if (error.message?.includes('File') || typeof File === 'undefined') {
      // Use alternative approach with form-data
      const formData = new FormData();
      formData.append('file', audioBuffer, {
        filename: 'audio.webm',
        contentType: 'audio/webm',
      });
      formData.append('model', 'whisper-1');

      const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.apis.whisper.key}`,
          ...formData.getHeaders(),
        },
        body: formData,
      });

      const data = await response.json();
      return data.text;
    }
    
    logger.error('Whisper transcription error:', error);
    throw new Error(`Speech-to-text failed: ${error.message}`);
  }
}

export async function parseCommand(text: string): Promise<MotionGenerationParams> {
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: COMMAND_PARSING_PROMPT,
        },
        {
          role: 'user',
          content: text,
        },
      ],
      temperature: 0.3,
      max_tokens: 200,
    });

    const responseText = completion.choices[0]?.message?.content || '{}';
    
    // Parse JSON response
    let parsed: MotionGenerationParams;
    try {
      parsed = JSON.parse(responseText);
    } catch (parseError) {
      // Try to extract JSON from markdown code blocks
      const jsonMatch = responseText.match(/```json\s*([\s\S]*?)\s*```/) || 
                       responseText.match(/```\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[1]);
      } else {
        throw new Error('Failed to parse LLM response as JSON');
      }
    }

    // Validate and set defaults
    if (!parsed.action) {
      throw new Error('No action found in parsed command');
    }

    return {
      action: parsed.action.toLowerCase(),
      style: parsed.style || 'default',
      speed: parsed.speed || 1.0,
      duration: parsed.duration || 5,
      motionClip: parsed.motionClip,
    };
  } catch (error: any) {
    logger.error('Command parsing error:', error);
    throw new Error(`Command parsing failed: ${error.message}`);
  }
}

export async function processCommand(
  userId: string,
  avatarId: string | null,
  commandType: 'voice' | 'text',
  payload: string | Buffer
) {
  try {
    let commandText: string;
    let parsedAction: MotionGenerationParams | null = null;
    let result: any = null;

    // Step 1: Convert voice to text if needed
    if (commandType === 'voice') {
      const audioBuffer = Buffer.isBuffer(payload) 
        ? payload 
        : Buffer.from(payload as string, 'base64');
      commandText = await transcribeAudio(audioBuffer);
    } else {
      commandText = payload as string;
    }

    // Step 2: Parse command using LLM
    parsedAction = await parseCommand(commandText);

    // Step 3: Generate motion if avatar is provided
    if (avatarId) {
      const motionJob = await generateMotion(avatarId, parsedAction);
      result = {
        motionJobId: motionJob.id,
        animationUrl: motionJob.animationUrl,
        status: motionJob.status,
      };
    }

    // Step 4: Log command
    const commandLog = await prisma.commandLog.create({
      data: {
        userId,
        avatarId,
        commandText,
        parsedAction: parsedAction as any,
        result,
      },
    });

    return {
      commandId: commandLog.id,
      commandText,
      parsedAction,
      result,
    };
  } catch (error: any) {
    logger.error('Command processing error:', error);
    
    // Log failed command
    await prisma.commandLog.create({
      data: {
        userId,
        avatarId,
        commandText: commandType === 'text' ? (payload as string) : '[voice transcription failed]',
        result: { error: error.message },
      },
    });

    throw error;
  }
}


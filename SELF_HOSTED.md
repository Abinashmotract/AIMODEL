# Self-Hosted Avatar Generation Pipeline

This guide explains how to set up a self-hosted avatar generation pipeline using PIFuHD or NeRF instead of third-party APIs.

## Overview

Instead of using Ready Player Me API, you can run your own avatar generation pipeline using:
- **PIFuHD**: High-resolution 3D human reconstruction from images
- **NeRF**: Neural Radiance Fields for 3D scene representation
- **Blender**: For converting outputs to GLB format

## Prerequisites

- NVIDIA GPU with CUDA support (8GB+ VRAM recommended)
- Python 3.8+
- CUDA 11.0+
- Blender 3.0+

## Option 1: PIFuHD Pipeline

### Installation

1. **Clone PIFuHD Repository**
   ```bash
   git clone https://github.com/facebookresearch/pifuhd.git
   cd pifuhd
   ```

2. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

3. **Download Pre-trained Models**
   ```bash
   # Download from PIFuHD releases
   wget https://github.com/facebookresearch/pifuhd/releases/download/v1.0/checkpoints.zip
   unzip checkpoints.zip
   ```

### Integration with DanceAvatar

1. **Create Avatar Generation Service**
   Create `server/src/services/pifuhdService.ts`:
   ```typescript
   import { exec } from 'child_process';
   import { promisify } from 'util';
   import path from 'path';
   
   const execAsync = promisify(exec);
   
   export async function generateAvatarWithPIFuHD(
     photoPaths: string[],
     outputDir: string
   ): Promise<string> {
     // Run PIFuHD inference
     const command = `python -m apps.simple_test \
       --input_path ${photoPaths[0]} \
       --out_path ${outputDir} \
       --ckpt_path ./checkpoints/pifuhd.pt`;
     
     await execAsync(command);
     
     // PIFuHD outputs OBJ file, convert to GLB
     const objPath = path.join(outputDir, 'pifuhd_final.obj');
     const glbPath = path.join(outputDir, 'avatar.glb');
     
     await convertOBJtoGLB(objPath, glbPath);
     
     return glbPath;
   }
   
   async function convertOBJtoGLB(objPath: string, glbPath: string) {
     // Use Blender Python script
     const script = `
       import bpy
       import sys
       
       # Clear default scene
       bpy.ops.object.select_all(action='SELECT')
       bpy.ops.object.delete()
       
       # Import OBJ
       bpy.ops.import_scene.obj(filepath="${objPath}")
       
       # Export GLB
       bpy.ops.export_scene.gltf(
         filepath="${glbPath}",
         export_format='GLB'
       )
     `;
     
     await execAsync(`blender --background --python-expr "${script}"`);
   }
   ```

2. **Update Avatar Service**
   Modify `server/src/services/avatarService.ts` to use PIFuHD:
   ```typescript
   import { generateAvatarWithPIFuHD } from './pifuhdService';
   
   // Instead of calling Ready Player Me API:
   const glbPath = await generateAvatarWithPIFuHD(photoUrls, outputDir);
   ```

## Option 2: NeRF Pipeline

### Installation

1. **Install Instant-NGP**
   ```bash
   git clone --recursive https://github.com/NVlabs/instant-ngp.git
   cd instant-ngp
   ```

2. **Build**
   ```bash
   cmake . -B build
   cmake --build build --config RelWithDebInfo
   ```

### Integration

1. **Prepare Images**
   - Ensure images are from multiple angles
   - Use COLMAP for camera pose estimation

2. **Run NeRF Training**
   ```bash
   ./build/testbed --scene data/your_scene
   ```

3. **Extract Mesh**
   ```bash
   # Extract mesh from NeRF
   ./build/testbed --scene data/your_scene --save_mesh output.obj
   ```

4. **Convert to GLB**
   Use Blender script as shown in PIFuHD section.

## Option 3: Using Blender Python API

For simpler workflows, you can use Blender's Python API directly:

```python
# generate_avatar.py
import bpy
import sys
import os

def generate_avatar_from_photos(photo_paths, output_path):
    # Clear scene
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()
    
    # Create base mesh (simplified example)
    bpy.ops.mesh.primitive_cube_add(size=2, location=(0, 0, 1))
    
    # Add materials and textures from photos
    for i, photo_path in enumerate(photo_paths):
        # Load image as texture
        img = bpy.data.images.load(photo_path)
        mat = bpy.data.materials.new(name=f"Material_{i}")
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes["Principled BSDF"]
        tex = mat.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image = img
        mat.node_tree.links.new(tex.outputs[0], bsdf.inputs[0])
    
    # Export as GLB
    bpy.ops.export_scene.gltf(
        filepath=output_path,
        export_format='GLB',
        export_materials='EXPORT'
    )

if __name__ == "__main__":
    photo_paths = sys.argv[1:-1]
    output_path = sys.argv[-1]
    generate_avatar_from_photos(photo_paths, output_path)
```

## Docker Setup for Self-Hosted Pipeline

Create `server/Dockerfile.pifuhd`:

```dockerfile
FROM nvidia/cuda:11.0-cudnn8-runtime-ubuntu20.04

WORKDIR /app

# Install Python and dependencies
RUN apt-get update && apt-get install -y \
    python3.8 \
    python3-pip \
    git \
    wget \
    && rm -rf /var/lib/apt/lists/*

# Install PIFuHD
RUN git clone https://github.com/facebookresearch/pifuhd.git /app/pifuhd
WORKDIR /app/pifuhd
RUN pip3 install -r requirements.txt

# Download models
RUN wget https://github.com/facebookresearch/pifuhd/releases/download/v1.0/checkpoints.zip && \
    unzip checkpoints.zip && \
    rm checkpoints.zip

WORKDIR /app

# Copy service code
COPY src/services/pifuhdService.ts ./

CMD ["python3", "-m", "pifuhd.apps.simple_test"]
```

## Queue Worker for Self-Hosted

Update `server/src/queues/avatarQueue.ts`:

```typescript
import { generateAvatarWithPIFuHD } from '../services/pifuhdService';

// In worker job handler:
const glbPath = await generateAvatarWithPIFuHD(photoUrls, outputDir);

// Upload GLB to S3
const s3Key = generateS3Key(`avatars/${avatarId}`, 'avatar.glb');
await uploadToS3(s3Key, fs.readFileSync(glbPath), 'model/gltf-binary');
```

## Performance Optimization

1. **GPU Acceleration**
   - Use CUDA for faster inference
   - Batch process multiple avatars

2. **Caching**
   - Cache intermediate results
   - Reuse common meshes

3. **Model Optimization**
   - Use quantized models
   - Reduce mesh complexity

## Troubleshooting

### CUDA Out of Memory
- Reduce batch size
- Use smaller model variants
- Process images sequentially

### Slow Generation
- Use GPU acceleration
- Optimize image resolution
- Cache preprocessed images

### GLB Export Issues
- Ensure Blender is installed
- Check file permissions
- Verify mesh is valid

## Alternative: Use Existing Models

Instead of generating from scratch, you can:
1. Use pre-made avatar templates
2. Apply photo-based texture mapping
3. Use face/body detection to match features

Example:
```typescript
// Match user photos to avatar template
const template = await loadAvatarTemplate('default_male.glb');
const texture = await generateTextureFromPhotos(photoUrls);
await applyTextureToAvatar(template, texture);
```

## Cost Comparison

**Third-Party API (Ready Player Me)**
- Cost: ~$0.10-0.50 per avatar
- Time: ~30-60 seconds
- Maintenance: None

**Self-Hosted (PIFuHD)**
- Cost: GPU server (~$0.50-2.00/hour)
- Time: ~2-5 minutes per avatar
- Maintenance: Model updates, infrastructure

Choose based on:
- Volume of avatars
- Budget constraints
- Control requirements
- Technical expertise


import { Suspense, useRef, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF, useAnimations, Environment } from '@react-three/drei';
import { Group, AnimationClip } from 'three';
import { Box, CircularProgress } from '@mui/material';

interface AvatarViewerProps {
  avatarUrl: string;
  animationUrl?: string | null;
}

function AvatarModel({ url }: { url: string }) {
  const group = useRef<Group>(null);
  const { scene, animations } = useGLTF(url);
  
  // Get animations if available
  const { actions, mixer } = useAnimations(animations, group);

  useEffect(() => {
    // Play first animation if available
    if (animations.length > 0 && actions[animations[0].name]) {
      actions[animations[0].name]?.play();
    }
  }, [animations, actions]);

  return <primitive ref={group} object={scene} />;
}

function AvatarWithAnimation({ avatarUrl, animationUrl }: AvatarViewerProps) {
  const group = useRef<Group>(null);
  const { scene: avatarScene } = useGLTF(avatarUrl);
  const { scene: animationScene, animations } = animationUrl 
    ? useGLTF(animationUrl) 
    : { scene: null, animations: [] };

  const { actions, mixer } = useAnimations(animations, group);

  useEffect(() => {
    if (animationUrl && animations.length > 0) {
      // Clone animations to avatar
      animations.forEach((clip: AnimationClip) => {
        const action = mixer.clipAction(clip, group.current!);
        action.play();
      });
    }
  }, [animationUrl, animations, mixer]);

  return <primitive ref={group} object={avatarScene} />;
}

export default function AvatarViewer({ avatarUrl, animationUrl }: AvatarViewerProps) {
  return (
    <Box sx={{ width: '100%', height: '600px', bgcolor: '#1a1a1a' }}>
      <Canvas camera={{ position: [0, 1.6, 3], fov: 50 }}>
        <Suspense fallback={null}>
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 10, 5]} intensity={1} />
          <pointLight position={[-10, -10, -5]} intensity={0.5} />
          <Environment preset="sunset" />
          
          {animationUrl ? (
            <AvatarWithAnimation avatarUrl={avatarUrl} animationUrl={animationUrl} />
          ) : (
            <AvatarModel url={avatarUrl} />
          )}
          
          <OrbitControls
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            minDistance={2}
            maxDistance={10}
          />
        </Suspense>
      </Canvas>
    </Box>
  );
}



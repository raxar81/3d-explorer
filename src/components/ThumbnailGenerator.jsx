import React, { useRef, useEffect, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF, Center } from '@react-three/drei';
import * as THREE from 'three';

// 缩略图模型组件
function ThumbnailModel({ url, onThumbnailGenerated }) {
  const { scene } = useGLTF(url);
  const modelRef = useRef();
  const { gl, camera } = useThree();
  
  useEffect(() => {
    if (scene && gl && camera) {
      // 设置模型自动旋转和优化显示
      if (modelRef.current) {
        const box = new THREE.Box3().setFromObject(scene);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        
        // 计算合适的相机距离
        const fov = camera.fov * (Math.PI / 180); // 转换为弧度
        const distance = maxDim / (2 * Math.tan(fov / 2)) * 1.5; // 1.5倍距离确保完整显示
        
        // 重置模型变换
        scene.position.set(0, 0, 0);
        scene.rotation.set(0, 0, 0);
        scene.scale.set(1, 1, 1);
        
        // 将模型移动到原点
        scene.position.copy(center).multiplyScalar(-1);
        
        // 设置相机位置 - 从模型中心向外的合理距离
        const cameraPosition = new THREE.Vector3(1, 0.8, 1).normalize().multiplyScalar(distance);
        camera.position.copy(cameraPosition);
        
        // 相机对准模型中心
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
        
        console.log(`模型 ${scene.name || 'unknown'}: 尺寸=${maxDim.toFixed(2)}, 距离=${distance.toFixed(2)}, 中心=[${center.x.toFixed(2)}, ${center.y.toFixed(2)}, ${center.z.toFixed(2)}]`);
      }
      
      // 延迟生成缩略图，确保模型完全加载和定位
      setTimeout(() => {
        generateThumbnail(gl, camera, onThumbnailGenerated);
      }, 1200); // 增加延迟时间确保相机定位完成
    }
  }, [scene, gl, camera, onThumbnailGenerated]);

  useFrame(() => {
    if (modelRef.current) {
      modelRef.current.rotation.y += 0.005;
    }
  });

  return (
    <Center ref={modelRef}>
      <primitive object={scene} />
    </Center>
  );
}

// 生成缩略图函数
const generateThumbnail = (renderer, camera, callback) => {
  const canvas = renderer.domElement;
  const thumbnailSize = 256;
  
  // 创建临时canvas用于生成缩略图
  const thumbnailCanvas = document.createElement('canvas');
  thumbnailCanvas.width = thumbnailSize;
  thumbnailCanvas.height = thumbnailSize;
  const ctx = thumbnailCanvas.getContext('2d');
  
  // 绘制当前渲染内容到缩略图canvas
  ctx.drawImage(canvas, 0, 0, thumbnailSize, thumbnailSize);
  
  // 转换为数据URL
  const thumbnailUrl = thumbnailCanvas.toDataURL('image/jpeg', 0.8);
  
  if (callback) {
    callback(thumbnailUrl);
  }
};

// 缩略图生成器组件
function ThumbnailGenerator({ modelUrl, onGenerated, onError }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [hasError, setHasError] = useState(false);

  const handleThumbnailGenerated = (thumbnailUrl) => {
    setIsGenerating(false);
    setHasError(false);
    if (onGenerated) {
      onGenerated(thumbnailUrl);
    }
  };

  const handleError = (error) => {
    setIsGenerating(false);
    setHasError(true);
    console.warn('缩略图生成失败:', error);
    if (onError) {
      onError(error);
    }
  };

  React.useEffect(() => {
    if (modelUrl && !hasError) {
      setIsGenerating(true);
    }
  }, [modelUrl, hasError]);

  if (!modelUrl || hasError) return null;

  return (
    <div style={{ 
      width: '256px', 
      height: '256px', 
      position: 'absolute', 
      left: '-9999px',
      top: '-9999px' 
    }}>
      <Canvas
        camera={{ 
          position: [2, 1.6, 2], // 初始位置，将在useEffect中动态调整
          fov: 45,
          near: 0.1,
          far: 100
        }}
        gl={{ 
          preserveDrawingBuffer: true,
          antialias: false,
          alpha: false,
          powerPreference: 'low-power'
        }}
        onCreated={({ gl }) => {
          gl.setSize(256, 256);
        }}
      >
        {/* 增强的光照设置 */}
        <ambientLight intensity={0.8} color="#ffffff" />
        <directionalLight position={[5, 5, 5]} intensity={1.2} color="#ffffff" />
        <directionalLight position={[-3, 3, -3]} intensity={0.8} color="#b3d9ff" />
        <directionalLight position={[0, -3, 0]} intensity={0.4} color="#ffffff" />
        
        {/* 不使用Environment组件避免网络请求 */}
        
        <React.Suspense 
          fallback={null}
          onError={handleError}
        >
          <ThumbnailModel 
            url={modelUrl} 
            onThumbnailGenerated={handleThumbnailGenerated}
          />
        </React.Suspense>
      </Canvas>
    </div>
  );
}

export default ThumbnailGenerator;
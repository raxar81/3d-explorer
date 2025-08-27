import React, { Suspense, useRef, useState } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { 
  OrbitControls, 
  useGLTF, 
  Center,
  Text,
  Html,
  Stats
} from '@react-three/drei';
import * as THREE from 'three';
import ErrorBoundary from './ErrorBoundary';

// 性能统计组件
function PerformanceStats({ show }) {
  if (!show) return null;
  return <Stats showPanel={0} className="stats" />;
}

// GLB模型加载组件
function Model({ url, onLoad, onError }) {
  const { scene, animations } = useGLTF(url);
  const ref = useRef();
  const threeState = useThree();
  const { camera } = threeState;
  const hasInitialized = useRef(false); // 添加初始化标记
  
  React.useEffect(() => {
    if (scene && !hasInitialized.current) {
      hasInitialized.current = true; // 标记为已初始化
      
      // 启用阴影
      scene.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          
          // 优化材质 - 增强可见度
          if (child.material) {
            if (Array.isArray(child.material)) {
              child.material.forEach(mat => {
                // 增强材质亮度
                if (mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial) {
                  mat.envMapIntensity = 0.8;
                  mat.metalness = Math.min(mat.metalness * 1.2, 1);
                  mat.roughness = Math.max(mat.roughness * 0.8, 0.1);
                }
                // 为非金属材质添加轻微的自发光
                if (mat.metalness < 0.5) {
                  mat.emissive = new THREE.Color(0x111111);
                }
                mat.needsUpdate = true;
              });
            } else {
              // 增强材质亮度
              if (child.material.isMeshStandardMaterial || child.material.isMeshPhysicalMaterial) {
                child.material.envMapIntensity = 0.8;
                child.material.metalness = Math.min(child.material.metalness * 1.2, 1);
                child.material.roughness = Math.max(child.material.roughness * 0.8, 0.1);
              }
              // 为非金属材质添加轻微的自发光
              if (child.material.metalness < 0.5) {
                child.material.emissive = new THREE.Color(0x111111);
              }
              child.material.needsUpdate = true;
            }
          }
        }
      });
      
      // 计算模型边界盒
      const box = new THREE.Box3().setFromObject(scene);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);
      
      // 计算合适的相机距离
      const fov = camera.fov * (Math.PI / 180);
      const optimalDistance = maxDim / (2 * Math.tan(fov / 2)) * 1.8;
      
      // 只在首次加载时设置相机位置，之后让用户自由控制
      const direction = new THREE.Vector3(1, 0.6, 1).normalize();
      const newCameraPosition = center.clone().add(direction.multiplyScalar(optimalDistance));
      
      // 平滑过渡到新位置而不是直接设置
      camera.position.copy(newCameraPosition);
      camera.lookAt(center);
      
      // 设置OrbitControls的目标点（只设置一次）
      const controls = threeState.controls;
      if (controls && controls.target) {
        controls.target.copy(center);
        controls.update();
      }
      
      onLoad({
        boundingBox: box,
        size: size,
        center: center,
        animations: animations,
        optimalDistance: optimalDistance
      });
    }
  }, [scene, animations, camera, threeState, onLoad]);

  return (
    <Center ref={ref}>
      <primitive object={scene} />
    </Center>
  );
}

// 加载指示器组件
function LoadingIndicator() {
  return (
    <Html center>
      <div style={{
        color: 'white',
        fontSize: '18px',
        textAlign: 'center',
        padding: '20px',
        backgroundColor: 'rgba(0,0,0,0.7)',
        borderRadius: '8px'
      }}>
        <div>正在加载模型...</div>
        <div style={{ marginTop: '10px', fontSize: '14px', opacity: 0.8 }}>
          请稍候
        </div>
      </div>
    </Html>
  );
}

// 错误显示组件
function ErrorDisplay({ error }) {
  return (
    <Html center>
      <div style={{
        color: '#ff6b6b',
        fontSize: '16px',
        textAlign: 'center',
        padding: '20px',
        backgroundColor: 'rgba(0,0,0,0.8)',
        borderRadius: '8px',
        maxWidth: '300px'
      }}>
        <div>模型加载失败</div>
        <div style={{ marginTop: '10px', fontSize: '12px', opacity: 0.8 }}>
          {error || '请检查文件格式是否正确'}
        </div>
      </div>
    </Html>
  );
}

// 高级光照组件
function AdvancedLighting() {
  return (
    <>
      {/* 主要环境光 - 增强亮度 */}
      <ambientLight intensity={0.5} color="#ffffff" />
      
      {/* 主光源 - 模拟太阳光 */}
      <directionalLight 
        position={[10, 15, 10]} 
        intensity={1.5}
        color="#fff5e6"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={50}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-bias={-0.0001}
      />
      
      {/* 辅助光源 - 填充阴影 */}
      <directionalLight 
        position={[-5, 8, -5]} 
        intensity={0.6}
        color="#b3d9ff"
      />
      
      {/* 顶部光源 - 增强立体感 */}
      <directionalLight 
        position={[0, 20, 0]} 
        intensity={0.4}
        color="#ffffff"
      />
      
      {/* 后方补光 */}
      <directionalLight 
        position={[0, 5, -10]} 
        intensity={0.3}
        color="#ffd700"
      />
      
      {/* 点光源 - 增加细节 */}
      <pointLight 
        position={[5, 5, 5]} 
        intensity={0.8}
        distance={30}
        decay={2}
        color="#ffeb3b"
      />
      
      <pointLight 
        position={[-5, 3, -5]} 
        intensity={0.5}
        distance={25}
        decay={2}
        color="#2196f3"
      />
      
      {/* 底部反射光 */}
      <pointLight 
        position={[0, -5, 0]} 
        intensity={0.3}
        distance={20}
        decay={2}
        color="#ffffff"
      />
    </>
  );
}

// 改进的网格背景
function EnhancedGridBackground() {
  return (
    <group>
      {/* 主网格 */}
      <gridHelper 
        args={[30, 30, '#555555', '#333333']} 
        position={[0, -2, 0]} 
      />
      {/* 地面平面 - 接收阴影 */}
      <mesh 
        position={[0, -2.01, 0]} 
        rotation={[-Math.PI / 2, 0, 0]} 
        receiveShadow
      >
        <planeGeometry args={[50, 50]} />
        <shadowMaterial opacity={0.3} />
      </mesh>
    </group>
  );
}

// 主要的模型查看器组件
function ModelViewer({ modelUrl, onModelLoad, showGrid = true }) {
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleModelLoad = (modelInfo) => {
    setIsLoading(false);
    setError(null);
    if (onModelLoad) {
      onModelLoad(modelInfo);
    }
  };

  const handleError = (err) => {
    setIsLoading(false);
    setError(err.message || '加载失败');
    console.error('Model loading error:', err);
  };

  React.useEffect(() => {
    if (modelUrl) {
      setIsLoading(true);
      setError(null);
    }
  }, [modelUrl]);

  return (
    <div style={{ width: '100%', height: '100%', background: 'linear-gradient(to bottom, #1a1a1a 0%, #2d2d2d 100%)' }}>
      <ErrorBoundary 
        fallbackMessage="3D场景渲染失败，可能是由于模型文件损坏或网络问题。"
        showRetry={true}
        onRetry={() => window.location.reload()}
      >
        <Canvas
        camera={{ 
          position: [4, 3, 4], // 减小相机距离，从[8,6,8]改为[4,3,4]
          fov: 50, // 增大视野角度，让模型显示更大
          near: 0.1,
          far: 1000
        }}
        gl={{ 
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.2,
          shadowMap: true,
          shadowMapType: THREE.PCFSoftShadowMap,
          outputColorSpace: THREE.SRGBColorSpace,
          physicallyCorrectLights: true
        }}
        shadows
      >
        {/* 高级光照系统 */}
        <AdvancedLighting />
        
        {/* 雾效果 */}
        <fog attach="fog" args={['#1a1a1a', 30, 100]} />
        
        {/* 增强的网格背景 */}
        {showGrid && <EnhancedGridBackground />}
        
        {/* 增强的轨道控制器 */}
        <OrbitControls
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          dampingFactor={0.08}
          enableDamping={true}
          screenSpacePanning={false}
          minDistance={1} // 减小最小距离
          maxDistance={30} // 减小最大距离
          maxPolarAngle={Math.PI * 0.9}
          minPolarAngle={Math.PI * 0.1}
          autoRotate={false}
          autoRotateSpeed={0.5}
          zoomSpeed={0.8}
          panSpeed={0.8}
          rotateSpeed={0.5}
          mouseButtons={{
            LEFT: THREE.MOUSE.ROTATE,
            MIDDLE: THREE.MOUSE.DOLLY,
            RIGHT: THREE.MOUSE.PAN
          }}
          touches={{
            ONE: THREE.TOUCH.ROTATE,
            TWO: THREE.TOUCH.DOLLY_PAN
          }}
          // 移动端优化设置
          enableKeys={false}
          keyPanSpeed={7.0}
          zoomToCursor={true}
          touchZoomSpeed={0.5}
          touchRotateSpeed={0.5}
          touchPanSpeed={0.5}
        />
        
        {/* 性能统计 */}
        <PerformanceStats show={true} />
        
        {/* 模型加载 */}
        {modelUrl && (
          <Suspense fallback={<LoadingIndicator />}>
            <Model 
              url={modelUrl} 
              onLoad={handleModelLoad}
              onError={handleError}
            />
          </Suspense>
        )}
        
        {/* 错误显示 */}
        {error && <ErrorDisplay error={error} />}
        
        {/* 默认提示文本 */}
        {!modelUrl && !error && (
          <Text
            position={[0, 0, 0]}
            fontSize={1}
            color="white"
            anchorX="center"
            anchorY="middle"
          >
            请选择一个GLB文件开始浏览
          </Text>
        )}
      </Canvas>
      </ErrorBoundary>
    </div>
  );
}

export default ModelViewer;
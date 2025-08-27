import React, { useState, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF, Stars, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import ErrorBoundary from './ErrorBoundary';

// 单个飞行飞船组件
function FlyingSpaceship({ url, flightPath, pathProgress, onLoad, onError, shipIndex, onPositionUpdate }) {
  const { scene, animations } = useGLTF(url);
  const shipRef = useRef();
  const mixerRef = useRef();
  const hasInitialized = useRef(false);
  
  // 为平滑转向添加状态
  const currentQuaternion = useRef(new THREE.Quaternion());
  const targetQuaternion = useRef(new THREE.Quaternion());
  const lastFlightDirection = useRef(new THREE.Vector3(1, 0, 0)); // 初始方向
  
  React.useEffect(() => {
    if (scene && !hasInitialized.current) {
      hasInitialized.current = true;
      
      // 启用阴影和优化材质
      scene.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          
          if (child.material) {
            if (Array.isArray(child.material)) {
              child.material.forEach(mat => {
                if (mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial) {
                  mat.envMapIntensity = 1.2;
                  mat.metalness = Math.min(mat.metalness * 1.5, 1);
                  mat.roughness = Math.max(mat.roughness * 0.6, 0.05);
                }
                // 增强飞船的发光效果
                if (mat.emissive) {
                  mat.emissive.multiplyScalar(1.5);
                }
                mat.needsUpdate = true;
              });
            } else {
              if (child.material.isMeshStandardMaterial || child.material.isMeshPhysicalMaterial) {
                child.material.envMapIntensity = 1.2;
                child.material.metalness = Math.min(child.material.metalness * 1.5, 1);
                child.material.roughness = Math.max(child.material.roughness * 0.6, 0.05);
              }
              if (child.material.emissive) {
                child.material.emissive.multiplyScalar(1.5);
              }
              child.material.needsUpdate = true;
            }
          }
        }
      });
      
      // 设置飞船动画
      if (animations && animations.length > 0) {
        const mixer = new THREE.AnimationMixer(scene);
        animations.forEach(clip => {
          const action = mixer.clipAction(clip);
          action.play();
        });
        mixerRef.current = mixer;
      }
      
      // 计算模型边界盒
      const box = new THREE.Box3().setFromObject(scene);
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);
      
      // 根据尺寸调整飞船大小（确保不会太大或太小）
      const targetSize = Math.random() * 0.6 + 0.8; // 0.8-1.4的随机缩放，让飞船更大更容易看到
      const scale = targetSize / maxDim;
      scene.scale.setScalar(scale);
      
      // 初始化飞船朝向状态
      currentQuaternion.current.copy(scene.quaternion);
      targetQuaternion.current.copy(scene.quaternion);
      
      onLoad({
        boundingBox: box,
        size: size,
        maxDim: maxDim,
        scale: scale
      });
    }
  }, [scene, animations, onLoad]);

  // 飞船飞行动画
  useFrame((state, delta) => {
    if (shipRef.current && flightPath && flightPath.length > 1) {
      // 更新动画混合器
      if (mixerRef.current) {
        mixerRef.current.update(delta);
      }
      
      // 计算当前飞行路径位置
      const segmentCount = flightPath.length - 1;
      const currentSegment = Math.floor(pathProgress * segmentCount);
      const segmentProgress = (pathProgress * segmentCount) % 1;
      
      if (currentSegment < segmentCount) {
        const currentPoint = flightPath[currentSegment];
        const nextPoint = flightPath[currentSegment + 1];
        
        // 插值计算飞船位置
        const newPosition = new THREE.Vector3().lerpVectors(
          currentPoint.position,
          nextPoint.position,
          segmentProgress
        );
        
        // 计算当前的瞬时飞行方向
        const instantDirection = new THREE.Vector3().subVectors(
          nextPoint.position,
          currentPoint.position
        ).normalize();
        
        // 使用渐进式方向变化，而不是瞬间改变
        const directionChangeFactor = 0.06; // 方向变化的速度（越小越平滑）
        lastFlightDirection.current.lerp(instantDirection, directionChangeFactor);
        lastFlightDirection.current.normalize();
        
        // 根据平滑后的方向计算目标朝向
        const lookAtMatrix = new THREE.Matrix4();
        const targetPos = newPosition.clone().add(lastFlightDirection.current);
        lookAtMatrix.lookAt(newPosition, targetPos, new THREE.Vector3(0, 1, 0));
        
        // 设置目标四元数
        targetQuaternion.current.setFromRotationMatrix(lookAtMatrix);
        
        // 应用朝向修正（适应不同模型的前方定义）
        const correctionQuat = new THREE.Quaternion().setFromAxisAngle(
          new THREE.Vector3(0, 1, 0),
          Math.PI
        );
        targetQuaternion.current.multiply(correctionQuat);
        
        // 平滑插值到目标朝向（这是关键！）
        const rotationLerpFactor = 0.04; // 旋转插值速度（越小转向越慢越平滑）
        currentQuaternion.current.slerp(targetQuaternion.current, rotationLerpFactor);
        
        // 应用位置和朝向
        shipRef.current.position.copy(newPosition);
        shipRef.current.quaternion.copy(currentQuaternion.current);
        
        // 通知相机控制器飞船的实时位置和方向
        if (onPositionUpdate) {
          onPositionUpdate(shipIndex, {
            position: newPosition.clone(),
            direction: lastFlightDirection.current.clone(),
            quaternion: currentQuaternion.current.clone()
          });
        }
        
        // 添加轻微的飞行摆动，模拟真实飞行中的微调
        const wobbleIntensity = 0.002; // 减小摆动幅度
        const wobbleFrequency = 0.3; // 减小摆动频率
        const wobble = Math.sin(state.clock.elapsedTime * wobbleFrequency + pathProgress * 3) * wobbleIntensity;
        
        // 应用摆动到飞船的roll轴（绕前进方向轴旋转）
        const wobbleQuat = new THREE.Quaternion().setFromAxisAngle(
          lastFlightDirection.current,
          wobble
        );
        shipRef.current.quaternion.multiply(wobbleQuat);
      }
    }
  });

  return (
    <group ref={shipRef}>
      <primitive object={scene} />
    </group>
  );
}

// 随机星空组件
function RandomStars({ count = 3000 }) {
  const starsRef = useRef();
  const [starsMaterial, setStarsMaterial] = useState(null);
  
  React.useEffect(() => {
    // 创建星星几何体
    const starsGeometry = new THREE.BufferGeometry();
    const starPositions = new Float32Array(count * 3);
    const starSizes = new Float32Array(count);
    const starColors = new Float32Array(count * 3);
    
    // 生成随机星星位置、大小和颜色
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      
      // 随机位置（球形分布，远距离）
      const radius = 80 + Math.random() * 120; // 80-200的半径，确保在远处
      const theta = Math.random() * Math.PI * 2; // 水平角度
      const phi = Math.acos(2 * Math.random() - 1); // 垂直角度
      
      starPositions[i3] = radius * Math.sin(phi) * Math.cos(theta);
      starPositions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      starPositions[i3 + 2] = radius * Math.cos(phi);
      
      // 随机大小（1-2.5像素，进一步减小以减少方块感）
      starSizes[i] = Math.random() * 1.5 + 1;
      
      // 随机颜色（大部分白色，少量红色和黄色）
      const brightness = 0.4 + Math.random() * 0.6; // 0.4-1.0的亮度
      const colorType = Math.random();
      
      if (colorType < 0.85) {
        // 85%的星星为白色
        const whiteVariation = 0.9 + Math.random() * 0.1;
        starColors[i3] = brightness * whiteVariation;
        starColors[i3 + 1] = brightness * whiteVariation;
        starColors[i3 + 2] = brightness;
      } else if (colorType < 0.93) {
        // 8%的星星为黄色
        starColors[i3] = brightness; // 红色分量
        starColors[i3 + 1] = brightness * 0.8; // 绿色分量
        starColors[i3 + 2] = brightness * 0.3; // 蓝色分量
      } else {
        // 7%的星星为红色
        starColors[i3] = brightness; // 红色分量
        starColors[i3 + 1] = brightness * 0.3; // 绿色分量
        starColors[i3 + 2] = brightness * 0.2; // 蓝色分量
      }
    }
    
    starsGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starsGeometry.setAttribute('size', new THREE.BufferAttribute(starSizes, 1));
    starsGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    
    // 创建圆形纹理
    const canvas = document.createElement('canvas');
    const size = 32;
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d');
    
    // 绘制圆形渐变
    const gradient = context.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.3, 'rgba(255,255,255,0.8)');
    gradient.addColorStop(0.7, 'rgba(255,255,255,0.3)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
    
    const starTexture = new THREE.CanvasTexture(canvas);
    
    // 创建星星材质（使用纹理）
    const material = new THREE.PointsMaterial({
      size: 1.2, // 稍微减小基础尺寸
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      map: starTexture, // 使用圆形纹理
      alphaTest: 0.1
    });
    
    setStarsMaterial({ geometry: starsGeometry, material });
  }, [count]);
  
  // 缓慢旋转动画
  useFrame((state, delta) => {
    if (starsRef.current) {
      starsRef.current.rotation.y += delta * 0.005; // 更慢的旋转
      starsRef.current.rotation.x += delta * 0.002;
    }
  });
  
  if (!starsMaterial) return null;
  
  return (
    <points ref={starsRef} geometry={starsMaterial.geometry} material={starsMaterial.material} />
  );
}

// 太阳GLB模型组件
function SunModel() {
  const { scene } = useGLTF('/sun.glb');
  const sunRef = useRef();
  
  // 太阳模型初始化
  React.useEffect(() => {
    if (scene) {
      // 遍历模型材质，恢复原始材质效果
      scene.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = false; // 太阳不投射阴影
          child.receiveShadow = false;
          
          if (child.material) {
            // 恢复原始材质，不添加发光效果
            if (Array.isArray(child.material)) {
              child.material.forEach(mat => {
                // 保持原始材质效果，不强制设置发光
                mat.needsUpdate = true;
              });
            } else {
              // 保持原始材质效果，不强制设置发光
              child.material.needsUpdate = true;
            }
          }
        }
      });
    }
  }, [scene]);
  
  // 太阳缓慢自转
  useFrame((state, delta) => {
    if (sunRef.current) {
      sunRef.current.rotation.y += delta * 0.1; // 缓慢自转
    }
  });
  
  return (
    <group ref={sunRef} position={[-30, -8, -50]}>
      <primitive object={scene} scale={[24, 24, 24]} />
      {/* 添加点光源模拟太阳光照 */}
      <pointLight 
        position={[0, 0, 0]}
        intensity={5.0}
        color="#FF6B47"
        distance={100}
        decay={2}
      />
    </group>
  );
}

// 月球GLB模型组件
function MoonModel() {
  const { scene } = useGLTF('/moon.glb');
  const moonRef = useRef();
  
  // 月球模型初始化
  React.useEffect(() => {
    if (scene) {
      // 遍历模型材质，设置月球效果
      scene.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          
          if (child.material) {
            // 设置月球材质效果
            if (Array.isArray(child.material)) {
              child.material.forEach(mat => {
                mat.emissive = new THREE.Color('#E6E6FA'); // 淡紫色微光
                mat.emissiveIntensity = 0.1;
                mat.needsUpdate = true;
              });
            } else {
              child.material.emissive = new THREE.Color('#E6E6FA');
              child.material.emissiveIntensity = 0.1;
              child.material.needsUpdate = true;
            }
          }
        }
      });
    }
  }, [scene]);
  
  // 月球缓慢自转
  useFrame((state, delta) => {
    if (moonRef.current) {
      moonRef.current.rotation.y += delta * 0.05; // 比太阳转得更慢
    }
  });
  
  return (
    <group ref={moonRef} position={[25, 10, -40]}>
      <primitive object={scene} scale={[16, 16, 16]} />
    </group>
  );
}

// 宇宙环境组件
// 星际母舰模型组件
function MothershipModel({ url, position, rotation = [0, 0, 0] }) {
  const { scene } = useGLTF(url);
  const mothershipRef = useRef();
  
  React.useEffect(() => {
    if (scene && mothershipRef.current) {
      // 设置母舰材质和阴影
      scene.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          
          if (child.material) {
            if (Array.isArray(child.material)) {
              child.material.forEach(mat => {
                if (mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial) {
                  mat.envMapIntensity = 1.5;
                  mat.metalness = Math.min(mat.metalness * 1.5, 1);
                  mat.roughness = Math.max(mat.roughness * 0.7, 0.05);
                }
                // 增强母舰的发光效果
                if (mat.emissive) {
                  mat.emissive.multiplyScalar(3.0);
                }
                mat.needsUpdate = true;
              });
            } else {
              if (child.material.isMeshStandardMaterial || child.material.isMeshPhysicalMaterial) {
                child.material.envMapIntensity = 1.5;
                child.material.metalness = Math.min(child.material.metalness * 1.5, 1);
                child.material.roughness = Math.max(child.material.roughness * 0.7, 0.05);
              }
              if (child.material.emissive) {
                child.material.emissive.multiplyScalar(3.0);
              }
              child.material.needsUpdate = true;
            }
          }
        }
      });
      
      // 放大30倍
      scene.scale.setScalar(30);
      console.log('🚢 母舰模型已加载:', url);
    }
  }, [scene, url]);
  
  return (
    <group ref={mothershipRef} position={position} rotation={rotation}>
      <primitive object={scene} />
    </group>
  );
}

function SpaceEnvironment() {
  const starsRef = useRef();
  
  // 添加调试信息
  React.useEffect(() => {
    console.log('⭐ SpaceEnvironment 组件已加载');
    if (starsRef.current) {
      console.log('⭐ Stars 组件已渲染:', starsRef.current);
    }
  }, []);
  
  useFrame(() => {
    if (starsRef.current) {
      // 星空极其缓慢旋转（几乎静止，只作为微妙的背景效果）
      starsRef.current.rotation.y += 0.00001;
      starsRef.current.rotation.x += 0.000005;
    }
  });
  
  return (
    <group>
      {/* 原始星空背景 */}
      <Stars 
        ref={starsRef}
        radius={80} 
        depth={40} 
        count={4000} 
        factor={2} 
        saturation={0.7} 
        speed={0.1}
      />
      
      {/* 随机大小和明暗的星空 */}
      <RandomStars count={2000} />
      
      {/* 用GLB模型替换蓝色星球 */}
      <React.Suspense fallback={null}>
        <MoonModel />
      </React.Suspense>
      
      {/* 用GLB模型替换红色太阳 */}
      <React.Suspense fallback={null}>
        <SunModel />
      </React.Suspense>
      
      {/* 静止的星际母舰 - mothership1 */}
      <React.Suspense fallback={null}>
        <MothershipModel 
          url="/mothership1.glb"
          position={[-12, 3, -8]} 
          rotation={[0, Math.PI * 0.3, 0]}
        />
      </React.Suspense>
      
      {/* 静止的星际母舰 - mothership2 */}
      <React.Suspense fallback={null}>
        <MothershipModel 
          url="/mothership2.glb"
          position={[15, -2, 10]} 
          rotation={[0, Math.PI * -0.7, 0]}
        />
      </React.Suspense>
      
      {/* 小行星带已删除，减少视觉干扰 */}
      
      {/* 发光粒子已删除，减少视觉干扰 */}
    </group>
  );
}

// 宇宙光照组件
function SpaceLighting() {
  return (
    <>
      {/* 主恒星光源 */}
      <directionalLight 
        position={[25, 25, 15]} 
        intensity={1.5}
        color="#FFF8DC"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={100}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={25}
        shadow-camera-bottom={-25}
      />
      
      {/* 蓝色次恒星 */}
      <directionalLight 
        position={[-15, 10, -20]} 
        intensity={0.8}
        color="#87CEEB"
      />
      
      {/* 环境光 */}
      <ambientLight intensity={0.3} color="#191970" />
      
      {/* 点光源模拟远处的恒星 */}
      <pointLight 
        position={[50, 25, 25]} 
        intensity={0.5}
        color="#FFD700"
        distance={75}
      />
      
      <pointLight 
        position={[-40, -15, 40]} 
        intensity={0.4}
        color="#FF6347"
        distance={60}
      />
    </>
  );
}

// 相机控制组件 - 重新设计为多相机系统
function CameraController({ cameraMode, setCameraMode, trackedShipIndex, spaceships, flightPaths, pathProgresses, shipPositions }) {
  const { camera, controls } = useThree();
  const targetRef = useRef(new THREE.Vector3(0, 0, 0));
  
  // 为每个飞船创建独立相机
  const shipCameras = useRef([]);
  const cameraLights = useRef([]); // 相机跟随光源
  const activeCameraRef = useRef(camera);
  
  // 初始化飞船相机
  useEffect(() => {
    if (spaceships.length > 0 && shipCameras.current.length !== spaceships.length) {
      shipCameras.current = spaceships.map((_, index) => {
        const shipCamera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
        shipCamera.position.set(0, 0, 0); // 初始位置将在useFrame中设置
        return shipCamera;
      });
      
      // 为每个相机创建跟随光源
      cameraLights.current = spaceships.map(() => {
        const light = new THREE.DirectionalLight('#FFFFFF', 1.5); // 白光，中等强度
        light.position.set(0, 0, 0); // 初始位置将在useFrame中设置
        return light;
      });
    }
  }, [spaceships.length]);
  
  useFrame((state) => {
    if (cameraMode === 'auto') {
      // 自动模式：相机缓慢移动但保持在合理范围内
      const time = state.clock.elapsedTime * 0.01;
      const radius = 8 + Math.sin(time * 0.5) * 3;
      const height = Math.sin(time * 0.3) * 5;
      
      camera.position.x = Math.cos(time) * radius;
      camera.position.y = height;
      camera.position.z = Math.sin(time) * radius;
      
      camera.lookAt(targetRef.current);
      activeCameraRef.current = camera;
      
    } else if (cameraMode === 'tracking' && trackedShipIndex >= 0 && shipPositions[trackedShipIndex]) {
      // 跟踪模式：只更新光源位置，让OrbitControls处理相机
      const cameraLight = cameraLights.current[trackedShipIndex];
      const shipData = shipPositions[trackedShipIndex];
      
      if (shipData && cameraLight) {
        const { position: shipPosition, direction: flightDirection } = shipData;
        
        // 只更新光源位置，不干扰相机控制
        const backwardOffset = flightDirection.clone().multiplyScalar(-2.5);
        const upwardOffset = new THREE.Vector3(0, 1.2, 0);
        const rightVector = new THREE.Vector3().crossVectors(flightDirection, new THREE.Vector3(0, 1, 0)).normalize();
        const sideOffset = rightVector.multiplyScalar(0.6);
        
        const cameraPosition = shipPosition.clone()
          .add(backwardOffset)
          .add(upwardOffset)
          .add(sideOffset);
        
        // 设置相机跟随光源：从相机位置照向飞船
        const lightOffset = backwardOffset.clone().multiplyScalar(0.5);
        const lightPosition = cameraPosition.clone().add(lightOffset);
        cameraLight.position.copy(lightPosition);
        
        // 设置光源照射方向：从光源位置指向飞船
        cameraLight.target.position.copy(shipPosition);
        cameraLight.target.updateMatrixWorld();
      }
    }
  });
  
  // 切换相机模式
  useEffect(() => {
    if (controls) {
      if (cameraMode === 'manual') {
        controls.enabled = true;
        controls.target.copy(targetRef.current);
        controls.enablePan = true;
        controls.enableZoom = true;
        controls.enableRotate = true;
        controls.minDistance = 3;
        controls.maxDistance = 25;
        controls.update();
      } else if (cameraMode === 'tracking') {
        // 跟踪模式下始终启用控制
        controls.enabled = true;
        controls.enablePan = false; // 禁用平移
        controls.enableZoom = true; // 允许缩放
        controls.enableRotate = true; // 允许旋转
        controls.minDistance = 1; // 最小距离
        controls.maxDistance = 10; // 最大距离
        
        // 设置目标位置
        if (trackedShipIndex >= 0 && shipPositions[trackedShipIndex]) {
          controls.target.copy(shipPositions[trackedShipIndex].position);
        }
        controls.update();
      } else {
        controls.enabled = false;
      }
    }
  }, [cameraMode, controls, trackedShipIndex]);
  
  // 更新跟踪模式下的控制目标
  useEffect(() => {
    if (controls && cameraMode === 'tracking' && trackedShipIndex >= 0 && shipPositions[trackedShipIndex]) {
      controls.target.copy(shipPositions[trackedShipIndex].position);
      controls.update();
    }
  }, [controls, cameraMode, trackedShipIndex, shipPositions]);
  
  return (
    <>
      {/* 渲染相机跟随光源 */}
      {cameraLights.current.map((light, index) => (
        <primitive key={`camera-light-${index}`} object={light} />
      ))}
    </>
  );
}

// 飞行管理器组件（在Canvas内部使用）
function FlightManager({ pathProgresses, setPathProgresses, flightSpeed }) {
  useFrame(() => {
    setPathProgresses(prev => 
      prev.map(progress => {
        const newProgress = progress + flightSpeed;
        return newProgress >= 1 ? 0 : newProgress; // 循环飞行
      })
    );
  });
  
  return null;
}

// 主屏保模式组件
function ScreensaverMode({ models, onExit }) {
  const [spaceships, setSpaceships] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [flightPaths, setFlightPaths] = useState([]);
  const [pathProgresses, setPathProgresses] = useState([]);
  const [cameraMode, setCameraMode] = useState('auto'); // 'auto', 'manual', 'tracking'
  const [trackedShipIndex, setTrackedShipIndex] = useState(-1); // 跟踪的飞船索引
  const [shipPositions, setShipPositions] = useState({}); // 存储飞船实时位置
  const [isFullscreen, setIsFullscreen] = useState(false); // 全屏状态
  
  // 飞行参数
  const FLIGHT_SPEED = 0.000075; // 飞行速度（再次大幅降低4倍，让飞船飞行极其缓慢优雅）
  const MAX_SPACESHIPS = Math.min(models.length, 6); // 最多同时显示6艘飞船
  const SPACE_SIZE = 18; // 飞行空间大小（适度扩大，给飞船更大的飞行空间）
  
  // 生成3D飞行路径（纯直线轨迹）
  const generateFlightPath = () => {
    const points = [];
    const numPoints = 30; // 路径点数量
    
    // 生成第一段直线轨迹
    const startPos = new THREE.Vector3(
      (Math.random() - 0.5) * SPACE_SIZE * 0.8,
      (Math.random() - 0.5) * SPACE_SIZE * 0.4,
      (Math.random() - 0.5) * SPACE_SIZE * 0.8
    );
    
    // 生成结束位置，确保有足够的距离形成长直线
    let endPos;
    do {
      endPos = new THREE.Vector3(
        (Math.random() - 0.5) * SPACE_SIZE * 0.8,
        (Math.random() - 0.5) * SPACE_SIZE * 0.4,
        (Math.random() - 0.5) * SPACE_SIZE * 0.8
      );
    } while (startPos.distanceTo(endPos) < SPACE_SIZE * 0.3); // 确保直线足够长
    
    // 计算飞行方向（整条轨迹保持相同方向）
    const flightDirection = new THREE.Vector3().subVectors(endPos, startPos).normalize();
    
    // 生成第一段直线的所有点
    for (let i = 0; i <= numPoints; i++) {
      const t = i / numPoints;
      
      // 线性插值计算位置
      const currentPos = new THREE.Vector3().lerpVectors(startPos, endPos, t);
      
      // 计算飞船朝向（始终指向飞行方向）
      const quaternion = new THREE.Quaternion();
      
      // 使用lookAt方法计算正确的朝向
      const lookAtMatrix = new THREE.Matrix4();
      const targetPosition = currentPos.clone().add(flightDirection);
      const upVector = new THREE.Vector3(0, 1, 0);
      
      lookAtMatrix.lookAt(currentPos, targetPosition, upVector);
      quaternion.setFromRotationMatrix(lookAtMatrix);
      
      // 如果飞船模型的前方不是Z轴负方向，需要调整
      // 大部分GLB模型的前方是+Z或+X方向，所以需要旋转180度
      const correctionQuaternion = new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 1, 0), // 绕Y轴旋转
        Math.PI // 180度
      );
      quaternion.multiply(correctionQuaternion);
      
      points.push({ position: currentPos.clone(), quaternion: quaternion.clone() });
    }
    
    // 为了循环飞行，生成第二段直线（从当前结束位置到新的随机位置）
    let secondEndPos;
    do {
      secondEndPos = new THREE.Vector3(
        (Math.random() - 0.5) * SPACE_SIZE * 0.8,
        (Math.random() - 0.5) * SPACE_SIZE * 0.4,
        (Math.random() - 0.5) * SPACE_SIZE * 0.8
      );
    } while (endPos.distanceTo(secondEndPos) < SPACE_SIZE * 0.3); // 确保第二段直线也足够长
    
    // 计算第二段的飞行方向
    const secondFlightDirection = new THREE.Vector3().subVectors(secondEndPos, endPos).normalize();
    
    // 生成第二段直线的点
    for (let i = 1; i <= numPoints; i++) {
      const t = i / numPoints;
      
      // 线性插值计算位置
      const currentPos = new THREE.Vector3().lerpVectors(endPos, secondEndPos, t);
      
      // 计算飞船朝向
      const quaternion = new THREE.Quaternion();
      
      const lookAtMatrix = new THREE.Matrix4();
      const targetPosition = currentPos.clone().add(secondFlightDirection);
      const upVector = new THREE.Vector3(0, 1, 0);
      
      lookAtMatrix.lookAt(currentPos, targetPosition, upVector);
      quaternion.setFromRotationMatrix(lookAtMatrix);
      
      const correctionQuaternion = new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 1, 0),
        Math.PI
      );
      quaternion.multiply(correctionQuaternion);
      
      points.push({ position: currentPos.clone(), quaternion: quaternion.clone() });
    }
    
    return points;
  };
  
  // 全屏状态检测
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(
        !!(document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.mozFullScreenElement ||
        document.msFullscreenElement)
      );
    };
    
    // 添加全屏状态变化监听器
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);
    
    // 初始化状态
    handleFullscreenChange();
    
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, []);

  // 初始化飞船
  useEffect(() => {
    if (models.length === 0) {
      setIsLoading(false);
      return;
    }
    
    // 随机选择要显示的飞船
    const selectedModels = models
      .sort(() => Math.random() - 0.5)
      .slice(0, MAX_SPACESHIPS);
    
    // 为每艘飞船生成飞行路径
    const paths = selectedModels.map(() => generateFlightPath());
    const progresses = selectedModels.map(() => Math.random()); // 随机起始位置
    
    setSpaceships(selectedModels);
    setFlightPaths(paths);
    setPathProgresses(progresses);
    setIsLoading(false);
  }, [models]);
  
  // 更新飞行进度 - 移动到Canvas内部的组件中
  // useFrame(() => {
  //   setPathProgresses(prev => 
  //     prev.map(progress => {
  //       const newProgress = progress + FLIGHT_SPEED;
  //       return newProgress >= 1 ? 0 : newProgress; // 循环飞行
  //     })
  //   );
  // });
  
  // 处理双击退出事件
  const handleDoubleClick = (event) => {
    if (cameraMode === 'tracking') {
      // 只退出跟踪模式，返回自动模式
      exitTrackingMode();
    } else {
      // 非跟踪模式下双击退出整个屏保
      onExit();
    }
  };
  
  // 处理鼠标事件，在跟踪模式下阻止退出
  const handleMouseEvent = (event) => {
    // 在跟踪模式下，阻止鼠标事件传播到外层容器
    if (cameraMode === 'tracking') {
      event.stopPropagation();
    } else {
      // 非跟踪模式下正常退出
      onExit();
    }
  };
  
  // 跟踪飞船的实时位置更新回调
  const handleShipPositionUpdate = (shipIndex, positionData) => {
    setShipPositions(prev => ({
      ...prev,
      [shipIndex]: positionData
    }));
  };
  
  // 切换到下一个飞船跟踪
  const switchToNextShip = () => {
    if (spaceships.length === 0) return;
    
    let nextIndex = trackedShipIndex + 1;
    if (nextIndex >= spaceships.length) {
      nextIndex = 0; // 循环到第一个
    }
    
    setTrackedShipIndex(nextIndex);
    setCameraMode('tracking');
  };
  
  // 退出跟踪模式
  const exitTrackingMode = () => {
    setTrackedShipIndex(-1);
    setCameraMode('auto');
  };
  
  // 键盘事件处理
  useEffect(() => {
    const handleKeyPress = (event) => {
      switch (event.key) {
        case 'Escape':
          onExit();
          break;
        case ' ': // 空格键
          event.preventDefault(); // 阻止页面滚动
          if (cameraMode === 'tracking') {
            // 如果已经在跟踪模式，切换到下一个飞船
            switchToNextShip();
          } else {
            // 如果不在跟踪模式，开始跟踪第一个飞船
            if (spaceships.length > 0) {
              setTrackedShipIndex(0);
              setCameraMode('tracking');
            }
          }
          break;
        case 'r':
        case 'R':
          // 重新生成飞行路径
          const newPaths = spaceships.map(() => generateFlightPath());
          setFlightPaths(newPaths);
          // 重新生成路径后退出跟踪模式
          exitTrackingMode();
          break;
        case 'c':
        case 'C':
          // 在自动和手动模式之间切换
          if (cameraMode === 'tracking') {
            exitTrackingMode();
          } else {
            setCameraMode(prev => prev === 'auto' ? 'manual' : 'auto');
          }
          break;
      }
    };
    
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [onExit, spaceships, cameraMode, trackedShipIndex]);
  
  if (models.length === 0) {
    return (
      <div style={{
        width: '100vw',
        height: '100vh',
        backgroundColor: '#000',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#fff',
        fontSize: '24px',
        cursor: 'pointer'
      }} onClick={onExit}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '20px' }}>🚀</div>
          <div>没有宇宙飞船模型</div>
          <div style={{ fontSize: '16px', marginTop: '20px', opacity: 0.7 }}>
            点击任意位置或按ESC退出
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      backgroundColor: '#000011',
      position: 'relative',
      cursor: cameraMode === 'tracking' ? 'default' : 'pointer'
    }} 
    onClick={cameraMode === 'tracking' ? undefined : onExit}
    onDoubleClick={handleDoubleClick}
    >
      {/* 控制说明 - 只在非全屏状态下显示 */}
      {!isFullscreen ? (
        <div style={{
          position: 'absolute',
          top: '20px',
          left: '20px',
          color: 'rgba(255,255,255,0.9)',
          fontSize: '14px',
          zIndex: 10,
          background: 'rgba(0,0,30,0.7)',
          padding: '12px 18px',
          borderRadius: '8px',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255,255,255,0.1)'
        }}>
          <div style={{ marginBottom: '5px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>🌌</span>
            <span>宇宙飞船飞行模拟</span>
          </div>
          <div style={{ fontSize: '12px', opacity: 0.8 }}>
            ESC退出 • 空格跟踪飞船 • R重新路径 • C切换相机({cameraMode === 'auto' ? '自动' : cameraMode === 'manual' ? '手动' : '跟踪'})
            {cameraMode === 'tracking' ? <div style={{ marginTop: '2px', color: '#FFD700' }}>跟踪模式：鼠标左键拖拽旋转 • 滚轮缩放 • 双击退出跟踪</div> : null}
          </div>
        </div>
      ) : null}
      
      {/* 飞船信息 - 只在非全屏状态下显示 */}
      {!isFullscreen && (
        <div style={{
          position: 'absolute',
          bottom: '20px',
          left: '20px',
          color: 'rgba(255,255,255,0.9)',
          fontSize: '14px',
          zIndex: 10,
          background: 'rgba(0,0,30,0.7)',
          padding: '15px 20px',
          borderRadius: '8px',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255,255,255,0.1)'
        }}>
          <div style={{ marginBottom: '8px', fontSize: '16px', fontWeight: 'bold' }}>
            🚀 {spaceships.length} 艘飞船在宇宙中飞行
            {cameraMode === 'tracking' && trackedShipIndex >= 0 && spaceships[trackedShipIndex] && (
              <div style={{ fontSize: '14px', color: '#FFD700', marginTop: '4px' }}>
                📡 跟踪: {spaceships[trackedShipIndex].name}
              </div>
            )}
          </div>
          {spaceships.slice(0, 3).map((ship, index) => (
            <div key={index} style={{ fontSize: '12px', opacity: 0.8, marginBottom: '2px' }}>
              • {ship.name}
            </div>
          ))}
          {spaceships.length > 3 && (
            <div style={{ fontSize: '12px', opacity: 0.6 }}>
              ... 还有 {spaceships.length - 3} 艘
            </div>
          )}
        </div>
      )}
      
      {/* 3D宇宙场景 */}
      <ErrorBoundary 
        fallbackMessage="宇宙飞行模拟渲染失败"
        showRetry={false}
      >
        <Canvas
          camera={{ 
            position: [8, 5, 8],
            fov: 60,
            near: 0.1,
            far: 500
          }}
          gl={{ 
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 0.8,
            shadowMap: { enabled: true, type: THREE.PCFSoftShadowMap },
            outputColorSpace: THREE.SRGBColorSpace
          }}
          onPointerDown={(e) => {
            if (cameraMode === 'tracking') {
              e.stopPropagation();
            }
          }}
          onWheel={(e) => {
            if (cameraMode === 'tracking') {
              e.stopPropagation();
            }
          }}
        >
          {/* 宇宙环境 */}
          <SpaceEnvironment />
          
          {/* 宇宙光照 */}
          <SpaceLighting />
          
          {/* 飞行管理器 */}
          <FlightManager 
            pathProgresses={pathProgresses}
            setPathProgresses={setPathProgresses}
            flightSpeed={FLIGHT_SPEED}
          />
          
          {/* 相机控制 */}
          <CameraController 
            cameraMode={cameraMode} 
            setCameraMode={setCameraMode}
            trackedShipIndex={trackedShipIndex}
            spaceships={spaceships}
            flightPaths={flightPaths}
            pathProgresses={pathProgresses}
            shipPositions={shipPositions}
          />
          
          {/* OrbitControls（在手动和跟踪模式下启用）*/}
          {(cameraMode === 'manual' || cameraMode === 'tracking') && (
            <OrbitControls 
              enablePan={cameraMode === 'manual'}
              enableZoom={true}
              enableRotate={true}
              target={cameraMode === 'tracking' && trackedShipIndex >= 0 && shipPositions[trackedShipIndex] 
                ? shipPositions[trackedShipIndex].position 
                : [0, 0, 0]}
              maxDistance={cameraMode === 'tracking' ? 10 : 25}
              minDistance={cameraMode === 'tracking' ? 1 : 3}
            />
          )}
          
          {/* 飞船舰队 */}
          {spaceships.map((ship, index) => {
            const modelUrl = `/models/${ship.fileName}`;
            const flightPath = flightPaths[index];
            const pathProgress = pathProgresses[index] || 0;
            
            return (
              <React.Suspense key={`${ship.id}-${index}`} fallback={null}>
                <FlyingSpaceship 
                  url={modelUrl}
                  flightPath={flightPath}
                  pathProgress={pathProgress}
                  shipIndex={index}
                  onPositionUpdate={handleShipPositionUpdate}
                  onLoad={(data) => console.log(`飞船 ${index} 加载完成:`, data)}
                  onError={(error) => console.warn(`飞船 ${index} 加载失败:`, error)}
                />
              </React.Suspense>
            );
          })}
        </Canvas>
      </ErrorBoundary>
    </div>
  );
}

export default ScreensaverMode;
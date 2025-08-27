import React, { useState } from 'react';

function UserGuide({ onClose }) {
  const [currentStep, setCurrentStep] = useState(0);
  
  const steps = [
    {
      title: '欢迎使用GLB模型浏览器！',
      content: (
        <div>
          <p>这是一个专业的3D模型浏览工具，支持GLB格式文件的实时预览和交互。</p>
          <div style={{ margin: '20px 0' }}>
            <strong>主要功能：</strong>
            <ul style={{ marginTop: '10px', paddingLeft: '20px' }}>
              <li>📁 模型库管理</li>
              <li>🎯 实时3D渲染</li>
              <li>🖱️ 交互式相机控制</li>
              <li>💡 高级光照系统</li>
              <li>📊 性能统计显示</li>
            </ul>
          </div>
        </div>
      )
    },
    {
      title: '添加模型文件',
      content: (
        <div>
          <p><strong>步骤 1：</strong> 将GLB文件放入项目文件夹</p>
          <div style={{ background: '#333', padding: '10px', borderRadius: '4px', margin: '10px 0', fontFamily: 'monospace' }}>
            public/models/your-model.glb
          </div>
          
          <p><strong>步骤 2：</strong> 编辑配置文件</p>
          <div style={{ background: '#333', padding: '10px', borderRadius: '4px', margin: '10px 0', fontFamily: 'monospace', fontSize: '12px' }}>
            src/services/modelService.js
          </div>
          
          <p><strong>步骤 3：</strong> 添加模型配置</p>
          <pre style={{ background: '#222', padding: '10px', borderRadius: '4px', fontSize: '11px', overflow: 'auto' }}>
{`{
  id: 'my_model',
  name: '我的模型',
  fileName: 'your-model.glb',
  description: '模型描述',
  tags: ['标签1', '标签2']
}`}
          </pre>
        </div>
      )
    },
    {
      title: '界面操作指南',
      content: (
        <div>
          <div style={{ marginBottom: '20px' }}>
            <h4>🖱️ 鼠标控制</h4>
            <ul style={{ paddingLeft: '20px' }}>
              <li><strong>左键拖拽：</strong> 旋转视角</li>
              <li><strong>右键拖拽：</strong> 平移视角</li>
              <li><strong>滚轮：</strong> 缩放模型</li>
            </ul>
          </div>
          
          <div style={{ marginBottom: '20px' }}>
            <h4>🎮 快捷操作</h4>
            <ul style={{ paddingLeft: '20px' }}>
              <li><strong>双击模型：</strong> 重置视角</li>
              <li><strong>ESC键：</strong> 返回模型列表</li>
            </ul>
          </div>
          
          <div>
            <h4>📊 信息面板</h4>
            <p>左侧面板显示当前模型的详细信息，包括尺寸、位置、动画等数据。</p>
          </div>
        </div>
      )
    },
    {
      title: '高级功能',
      content: (
        <div>
          <div style={{ marginBottom: '20px' }}>
            <h4>🎨 渲染选项</h4>
            <ul style={{ paddingLeft: '20px' }}>
              <li>PBR材质支持</li>
              <li>实时阴影渲染</li>
              <li>环境光照映射</li>
              <li>后处理效果</li>
            </ul>
          </div>
          
          <div style={{ marginBottom: '20px' }}>
            <h4>⚡ 性能优化</h4>
            <ul style={{ paddingLeft: '20px' }}>
              <li>自动LOD调整</li>
              <li>材质优化</li>
              <li>帧率监控</li>
              <li>内存管理</li>
            </ul>
          </div>
          
          <div>
            <h4>🔧 自定义配置</h4>
            <p>您可以通过修改配置文件来自定义光照、材质和渲染参数。</p>
          </div>
        </div>
      )
    }
  ];
  
  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };
  
  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };
  
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        backgroundColor: '#2a2a2a',
        padding: '30px',
        borderRadius: '12px',
        maxWidth: '600px',
        maxHeight: '80vh',
        overflow: 'auto',
        position: 'relative'
      }}>
        {/* 关闭按钮 */}
        <button
          style={{
            position: 'absolute',
            top: '15px',
            right: '15px',
            background: 'none',
            border: 'none',
            fontSize: '24px',
            color: '#888',
            cursor: 'pointer'
          }}
          onClick={onClose}
        >
          ×
        </button>
        
        {/* 标题 */}
        <h2 style={{
          margin: '0 0 20px 0',
          color: '#4CAF50',
          fontSize: '24px'
        }}>
          {steps[currentStep].title}
        </h2>
        
        {/* 内容 */}
        <div style={{
          color: '#fff',
          lineHeight: '1.6',
          marginBottom: '30px'
        }}>
          {steps[currentStep].content}
        </div>
        
        {/* 进度指示器 */}
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          marginBottom: '20px',
          gap: '8px'
        }}>
          {steps.map((_, index) => (
            <div
              key={index}
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                backgroundColor: index === currentStep ? '#4CAF50' : '#555',
                cursor: 'pointer'
              }}
              onClick={() => setCurrentStep(index)}
            />
          ))}
        </div>
        
        {/* 导航按钮 */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <button
            style={{
              padding: '10px 20px',
              backgroundColor: currentStep === 0 ? '#555' : '#666',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: currentStep === 0 ? 'not-allowed' : 'pointer'
            }}
            onClick={prevStep}
            disabled={currentStep === 0}
          >
            上一步
          </button>
          
          <span style={{ color: '#888', fontSize: '14px' }}>
            {currentStep + 1} / {steps.length}
          </span>
          
          <button
            style={{
              padding: '10px 20px',
              backgroundColor: currentStep === steps.length - 1 ? '#4CAF50' : '#666',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
            onClick={currentStep === steps.length - 1 ? onClose : nextStep}
          >
            {currentStep === steps.length - 1 ? '完成' : '下一步'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default UserGuide;
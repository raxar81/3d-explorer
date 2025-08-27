import React from 'react';

function ModelInfo({ modelData, fileName }) {
  if (!modelData) {
    return (
      <div style={{
        padding: '20px',
        backgroundColor: '#2a2a2a',
        borderRadius: '8px',
        color: '#fff',
        textAlign: 'center'
      }}>
        <div style={{ opacity: 0.7 }}>选择模型文件后将显示详细信息</div>
      </div>
    );
  }

  const { size, center, boundingBox, animations } = modelData;

  return (
    <div style={{
      padding: '20px',
      backgroundColor: '#2a2a2a',
      borderRadius: '8px',
      color: '#fff'
    }}>
      <h3 style={{ margin: '0 0 15px 0', color: '#4CAF50' }}>模型信息</h3>
      
      {fileName && (
        <div style={{ marginBottom: '15px' }}>
          <strong>文件名：</strong>
          <div style={{ fontSize: '14px', opacity: 0.8, marginTop: '5px' }}>
            {fileName}
          </div>
        </div>
      )}
      
      <div style={{ marginBottom: '15px' }}>
        <strong>模型尺寸：</strong>
        <div style={{ fontSize: '14px', opacity: 0.8, marginTop: '5px' }}>
          宽度: {size?.x?.toFixed(2)} 单位<br/>
          高度: {size?.y?.toFixed(2)} 单位<br/>
          深度: {size?.z?.toFixed(2)} 单位
        </div>
      </div>
      
      <div style={{ marginBottom: '15px' }}>
        <strong>中心位置：</strong>
        <div style={{ fontSize: '14px', opacity: 0.8, marginTop: '5px' }}>
          X: {center?.x?.toFixed(2)}<br/>
          Y: {center?.y?.toFixed(2)}<br/>
          Z: {center?.z?.toFixed(2)}
        </div>
      </div>
      
      <div style={{ marginBottom: '15px' }}>
        <strong>边界盒：</strong>
        <div style={{ fontSize: '14px', opacity: 0.8, marginTop: '5px' }}>
          最小值: ({boundingBox?.min?.x?.toFixed(2)}, {boundingBox?.min?.y?.toFixed(2)}, {boundingBox?.min?.z?.toFixed(2)})<br/>
          最大值: ({boundingBox?.max?.x?.toFixed(2)}, {boundingBox?.max?.y?.toFixed(2)}, {boundingBox?.max?.z?.toFixed(2)})
        </div>
      </div>
      
      {animations && animations.length > 0 && (
        <div style={{ marginBottom: '15px' }}>
          <strong>动画：</strong>
          <div style={{ fontSize: '14px', opacity: 0.8, marginTop: '5px' }}>
            共 {animations.length} 个动画
            {animations.map((anim, index) => (
              <div key={index} style={{ marginTop: '5px' }}>
                • {anim.name || `动画 ${index + 1}`} ({anim.duration?.toFixed(2)}s)
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ControlsInfo() {
  const [isMobile, setIsMobile] = React.useState(window.innerWidth <= 768);
  
  React.useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div style={{
      padding: '20px',
      backgroundColor: '#2a2a2a',
      borderRadius: '8px',
      color: '#fff'
    }}>
      <h3 style={{ margin: '0 0 15px 0', color: '#4CAF50' }}>操作说明</h3>
      
      <div style={{ fontSize: '14px', lineHeight: '1.6' }}>
        {isMobile ? (
          // 移动端操作说明
          <>
            <div style={{ marginBottom: '10px' }}>
              <strong>👆 触摸操作：</strong>
            </div>
            <div style={{ marginLeft: '10px', marginBottom: '15px' }}>
              • 单指滑动：旋转视角<br/>
              • 双指缩放：缩放模型<br/>
              • 双指拖拽：平移视角<br/>
            </div>
            
            <div style={{ marginBottom: '10px' }}>
              <strong>📋 查看信息：</strong>
            </div>
            <div style={{ marginLeft: '10px', marginBottom: '15px' }}>
              • 点击"📋 信息"按钮查看模型详情<br/>
              • 全屏模式下点击左上角"📋 查看信息"按钮<br/>
              • 点击"← 返回列表"返回主页
            </div>
            
            <div style={{ marginBottom: '10px' }}>
              <strong>🎯 特色功能：</strong>
            </div>
            <div style={{ marginLeft: '10px' }}>
              • 自动适配屏幕尺寸<br/>
              • 流畅触摸交互<br/>
              • 智能缩放和居中<br/>
              • 点击"⛶ 全屏"按钮进入沉浸式体验
            </div>
          </>
        ) : (
          // 桌面端操作说明
          <>
            <div style={{ marginBottom: '10px' }}>
              <strong>🖱️ 鼠标操作：</strong>
            </div>
            <div style={{ marginLeft: '10px', marginBottom: '15px' }}>
              • 左键拖拽：旋转视角<br/>
              • 右键拖拽：平移视角<br/>
              • 滚轮：缩放
            </div>
            
            <div style={{ marginBottom: '10px' }}>
              <strong>📁 文件支持：</strong>
            </div>
            <div style={{ marginLeft: '10px', marginBottom: '15px' }}>
              • 仅支持GLB格式<br/>
              • 拖拽或点击上传<br/>
              • 自动居中显示
            </div>
            
            <div style={{ marginBottom: '10px' }}>
              <strong>⌨️ 快捷键：</strong>
            </div>
            <div style={{ marginLeft: '10px', marginBottom: '15px' }}>
              • F11 或 Ctrl+F：切换全屏模式<br/>
              • F1 或 Ctrl+H：显示帮助<br/>
              • ESC：返回上一级
            </div>
            
            <div style={{ marginBottom: '10px' }}>
              <strong>🆘 全屏模式：</strong>
            </div>
            <div style={{ marginLeft: '10px', marginBottom: '15px' }}>
              • 自动隐藏侧边栏，最大化显示区域<br/>
              • 点击左上角"📋 查看信息"查看模型详情<br/>
              • 提供沉浸式的3D模型浏览体验
            </div>
            
            <div style={{ marginBottom: '10px' }}>
              <strong>🎯 功能特性：</strong>
            </div>
            <div style={{ marginLeft: '10px' }}>
              • 实时渲染<br/>
              • 自动光照<br/>
              • 网格背景<br/>
              • 模型信息显示<br/>
              • 全屏沉浸式体验
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export { ModelInfo, ControlsInfo };
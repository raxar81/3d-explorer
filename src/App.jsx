import React, { useState } from 'react';
import ModelViewer from './components/ModelViewer';
import ModelSelector from './components/ModelSelector';
import ScreensaverMode from './components/ScreensaverMode';
import { ModelInfo, ControlsInfo } from './components/InfoPanel';
import UserGuide from './components/UserGuide';
import './App.css';

function App() {
  const [selectedModel, setSelectedModel] = useState(null);
  const [modelUrl, setModelUrl] = useState(null);
  const [modelData, setModelData] = useState(null);
  const [currentView, setCurrentView] = useState('selector');
  const [isLoading, setIsLoading] = useState(false);
  const [showUserGuide, setShowUserGuide] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [showSidebar, setShowSidebar] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isScreensaverMode, setIsScreensaverMode] = useState(false);
  const [screensaverModels, setScreensaverModels] = useState([]);

  // 检测屏幕尺寸变化
  React.useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 768;
      setIsMobile(mobile);
      if (!mobile) {
        setShowSidebar(false);
      }
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // 全屏模式处理
  React.useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // 切换全屏模式
  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      console.warn('全屏模式切换失败:', error);
    }
  };

  const handleModelSelect = (model, url) => {
    setSelectedModel(model);
    setModelUrl(url);
    setModelData(null);
    setIsLoading(true);
    setCurrentView('viewer');
  };

  const handleModelLoad = (data) => {
    setModelData(data);
    setIsLoading(false);
  };

  const handleBackToSelector = () => {
    setCurrentView('selector');
    setSelectedModel(null);
    setModelUrl(null);
    setModelData(null);
    setIsLoading(false);
  };
  
  // 处理屏保模式
  const handleScreensaverMode = (models) => {
    setScreensaverModels(models);
    setIsScreensaverMode(true);
  };
  
  // 退出屏保模式
  const handleExitScreensaver = () => {
    setIsScreensaverMode(false);
    setScreensaverModels([]);
  };
  
  React.useEffect(() => {
    const handleKeyDown = (event) => {
      switch (event.key) {
        case 'Escape':
          if (isScreensaverMode) {
            handleExitScreensaver();
          } else if (currentView === 'viewer') {
            handleBackToSelector();
          } else if (showUserGuide) {
            setShowUserGuide(false);
          }
          break;
        case 'F1':
          event.preventDefault();
          setShowUserGuide(true);
          break;
        case 'F11':
          event.preventDefault();
          toggleFullscreen();
          break;
        case 'f':
        case 'F':
          if (event.ctrlKey || event.metaKey) {
            event.preventDefault();
            toggleFullscreen();
          }
          break;
        case 'h':
        case 'H':
          if (event.ctrlKey) {
            event.preventDefault();
            setShowUserGuide(true);
          }
          break;
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentView, showUserGuide, isScreensaverMode]);

  return (
    <div style={{
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: '#1a1a1a',
      color: '#fff',
      fontFamily: 'Arial, sans-serif',
      transition: 'all 0.3s ease'
    }}>
      {/* 屏保模式 */}
      {isScreensaverMode && (
        <ScreensaverMode 
          models={screensaverModels}
          onExit={handleExitScreensaver}
        />
      )}
      
      {/* 正常界面 */}
      {!isScreensaverMode && (
        <>
      <header style={{
        padding: isFullscreen ? (isMobile ? '5px 10px' : '8px 15px') : (isMobile ? '10px 15px' : '15px 20px'),
        backgroundColor: '#333',
        borderBottom: '1px solid #555',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: isMobile ? 'wrap' : 'nowrap',
        transition: 'all 0.3s ease',
        opacity: isFullscreen ? 0.9 : 1
      }}>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: isMobile ? '10px' : '20px',
          flex: isMobile ? '1 0 100%' : 'auto',
          marginBottom: isMobile ? '8px' : '0'
        }}>
          <h1 style={{ 
            margin: 0, 
            fontSize: isMobile ? '18px' : '24px', 
            color: '#4CAF50'
          }}>
            🎯 GLB模型浏览器
          </h1>
          
          {currentView === 'viewer' && (
            <>
              <button
                style={{
                  padding: isMobile ? '6px 12px' : '8px 16px',
                  backgroundColor: '#4CAF50',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: isMobile ? '12px' : '14px'
                }}
                onClick={handleBackToSelector}
              >
                ← 返回列表
              </button>
              
              {isMobile && (
                <button
                  style={{
                    padding: '6px 12px',
                    backgroundColor: '#555',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '12px'
                  }}
                  onClick={() => setShowSidebar(!showSidebar)}
                >
                  📋 信息
                </button>
              )}
            </>
          )}
        </div>
        
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: isMobile ? '8px' : '15px',
          flex: isMobile ? '1 0 100%' : 'auto'
        }}>
          {!isMobile && (
            <div style={{ fontSize: '14px', opacity: 0.7 }}>
              {currentView === 'selector' 
                ? '从模型库中选择要查看的3D模型' 
                : `正在查看: ${selectedModel?.name || '未知模型'}`
              }
            </div>
          )}
          
          <button
            style={{
              padding: isMobile ? '4px 8px' : '6px 12px',
              backgroundColor: 'transparent',
              color: '#4CAF50',
              border: '1px solid #4CAF50',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: isMobile ? '10px' : '12px'
            }}
            onClick={() => setShowUserGuide(true)}
          >
            ❓ 帮助
          </button>
          
          <button
            style={{
              padding: isMobile ? '4px 8px' : '6px 12px',
              backgroundColor: isFullscreen ? '#4CAF50' : 'transparent',
              color: isFullscreen ? 'white' : '#4CAF50',
              border: '1px solid #4CAF50',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: isMobile ? '10px' : '12px'
            }}
            onClick={toggleFullscreen}
            title={isFullscreen ? '退出全屏 (F11)' : '进入全屏 (F11)'}
          >
            {isFullscreen ? '🔳' : '⛶'} {isFullscreen ? '退出' : '全屏'}
          </button>
        </div>
      </header>

      <div style={{
        flex: 1,
        display: 'flex',
        minHeight: 0
      }}>
        {currentView === 'selector' ? (
          <div style={{
            flex: 1,
            backgroundColor: '#2a2a2a',
            borderRadius: '0',
            overflow: 'hidden'
          }}>
            <ModelSelector 
              onModelSelect={handleModelSelect}
              selectedModelId={selectedModel?.id}
              onScreensaverMode={handleScreensaverMode}
            />
          </div>
        ) : (
          <>
            {/* 桌面端侧边栏 */}
            {!isMobile && !isFullscreen && (
              <div style={{
                width: '320px',
                display: 'flex',
                flexDirection: 'column',
                gap: '20px',
                padding: '20px',
                backgroundColor: '#222',
                overflowY: 'auto'
              }}>
                {selectedModel && (
                  <div style={{
                    padding: '20px',
                    backgroundColor: '#2a2a2a',
                    borderRadius: '8px'
                  }}>
                    <h3 style={{ margin: '0 0 15px 0', color: '#4CAF50' }}>当前模型</h3>
                    <div style={{ marginBottom: '10px' }}>
                      <strong>名称：</strong> {selectedModel.name}
                    </div>
                    {selectedModel.description && (
                      <div style={{ marginBottom: '10px', fontSize: '14px', opacity: 0.8 }}>
                        {selectedModel.description}
                      </div>
                    )}
                    {selectedModel.tags && selectedModel.tags.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '10px' }}>
                        {selectedModel.tags.map((tag, index) => (
                          <span
                            key={index}
                            style={{
                              fontSize: '10px',
                              padding: '2px 6px',
                              backgroundColor: '#4CAF50',
                              color: 'white',
                              borderRadius: '10px'
                            }}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                
                <ModelInfo 
                  modelData={modelData} 
                  fileName={selectedModel?.fileName}
                />
                
                <ControlsInfo />
              </div>
            )}

            {/* 移动端侧边栏抽屉 */}
            {((isMobile && showSidebar) || (!isMobile && isFullscreen && showSidebar)) && (
              <div style={{
                position: 'fixed',
                top: '0',
                right: '0',
                width: '100%',
                height: '100%',
                backgroundColor: 'rgba(0,0,0,0.8)',
                zIndex: 1000,
                display: 'flex',
                justifyContent: 'flex-end'
              }}>
                <div style={{
                  width: isMobile ? '85%' : '400px',
                  maxWidth: isMobile ? '320px' : '400px',
                  backgroundColor: '#222',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '15px',
                  padding: '15px',
                  overflowY: 'auto',
                  boxShadow: '-4px 0 20px rgba(0,0,0,0.5)'
                }}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '10px'
                  }}>
                    <h3 style={{ margin: 0, color: '#4CAF50' }}>
                      {isFullscreen ? '全屏模式 - 模型信息' : '模型信息'}
                    </h3>
                    <button
                      style={{
                        padding: '4px 8px',
                        backgroundColor: '#666',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '12px'
                      }}
                      onClick={() => setShowSidebar(false)}
                    >
                      ×
                    </button>
                  </div>
                  
                  {selectedModel && (
                    <div style={{
                      padding: '15px',
                      backgroundColor: '#2a2a2a',
                      borderRadius: '8px'
                    }}>
                      <h4 style={{ margin: '0 0 10px 0', color: '#4CAF50' }}>当前模型</h4>
                      <div style={{ marginBottom: '8px', fontSize: '14px' }}>
                        <strong>名称：</strong> {selectedModel.name}
                      </div>
                      {selectedModel.description && (
                        <div style={{ marginBottom: '8px', fontSize: '12px', opacity: 0.8 }}>
                          {selectedModel.description}
                        </div>
                      )}
                      {selectedModel.tags && selectedModel.tags.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '8px' }}>
                          {selectedModel.tags.map((tag, index) => (
                            <span
                              key={index}
                              style={{
                                fontSize: '9px',
                                padding: '2px 6px',
                                backgroundColor: '#4CAF50',
                                color: 'white',
                                borderRadius: '8px'
                              }}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  
                  <ModelInfo 
                    modelData={modelData} 
                    fileName={selectedModel?.fileName}
                  />
                  
                  <ControlsInfo />
                </div>
              </div>
            )}

            <div style={{
              flex: 1,
              backgroundColor: '#2a2a2a',
              borderRadius: '0',
              overflow: 'hidden',
              position: 'relative'
            }}>
              {isLoading && (
                <div style={{
                  position: 'absolute',
                  top: '20px',
                  right: '20px',
                  padding: '10px 15px',
                  backgroundColor: 'rgba(0,0,0,0.8)',
                  borderRadius: '4px',
                  color: '#4CAF50',
                  fontSize: '14px',
                  zIndex: 10
                }}>
                  ⚡ 加载中...
                </div>
              )}
              
              {/* 全屏模式下的悬浮信息按钮 */}
              {isFullscreen && !isMobile && (
                <button
                  style={{
                    position: 'absolute',
                    top: '20px',
                    left: '20px',
                    padding: '8px 12px',
                    backgroundColor: 'rgba(0,0,0,0.7)',
                    color: '#4CAF50',
                    border: '1px solid #4CAF50',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    zIndex: 10,
                    backdropFilter: 'blur(10px)',
                    transition: 'all 0.3s ease'
                  }}
                  onClick={() => setShowSidebar(true)}
                  onMouseEnter={(e) => {
                    e.target.style.backgroundColor = 'rgba(76, 175, 80, 0.2)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.backgroundColor = 'rgba(0,0,0,0.7)';
                  }}
                >
                  📋 查看信息
                </button>
              )}
              
              <ModelViewer 
                modelUrl={modelUrl}
                onModelLoad={handleModelLoad}
                showGrid={true}
              />
            </div>
          </>
        )}
      </div>
        </>
      )}
      
      {/* 用户指南 */}
      {showUserGuide && !isScreensaverMode && (
        <UserGuide onClose={() => setShowUserGuide(false)} />
      )}
    </div>
  );
}

export default App;

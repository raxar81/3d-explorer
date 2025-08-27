import React, { useState, useEffect } from 'react';
import { getModelList, getModelUrlFromConfig, checkModelExists } from '../services/modelService';
import ThumbnailGenerator from './ThumbnailGenerator';
import thumbnailCache from '../services/thumbnailCache';

// 单个模型卡片组件
function ModelCard({ model, isSelected, onSelect, thumbnailUrl, isGeneratingThumbnail, isFromCache }) {
  const [imageError, setImageError] = useState(false);
  
  const handleImageError = () => {
    setImageError(true);
  };

  return (
    <div
      style={{
        border: `2px solid ${isSelected ? '#4CAF50' : '#444'}`,
        borderRadius: '8px',
        padding: '12px',
        backgroundColor: isSelected ? 'rgba(76, 175, 80, 0.1)' : '#2a2a2a',
        cursor: 'pointer',
        transition: 'all 0.3s ease',
        position: 'relative',
        minHeight: '280px'
      }}
      onClick={() => onSelect(model)}
      onMouseEnter={(e) => {
        if (!isSelected) {
          e.target.style.borderColor = '#666';
          e.target.style.backgroundColor = '#333';
        }
      }}
      onMouseLeave={(e) => {
        if (!isSelected) {
          e.target.style.borderColor = '#444';
          e.target.style.backgroundColor = '#2a2a2a';
        }
      }}
    >
      {/* 缩略图区域 */}
      <div style={{
        width: '100%',
        height: '180px',
        backgroundColor: '#1a1a1a',
        borderRadius: '4px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: '12px',
        overflow: 'hidden',
        position: 'relative'
      }}>
        {isGeneratingThumbnail ? (
          <div style={{ textAlign: 'center', color: '#888' }}>
            <div style={{ fontSize: '24px', marginBottom: '8px' }}>⚡</div>
            <div style={{ fontSize: '12px' }}>生成预览中...</div>
          </div>
        ) : thumbnailUrl && !imageError ? (
          <img
            src={thumbnailUrl}
            alt={model.name}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              borderRadius: '4px'
            }}
            onError={handleImageError}
          />
        ) : model.thumbnail && !imageError ? (
          <img
            src={model.thumbnail}
            alt={model.name}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              borderRadius: '4px'
            }}
            onError={handleImageError}
          />
        ) : (
          <div style={{ textAlign: 'center', color: '#888' }}>
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>🎯</div>
            <div style={{ fontSize: '12px' }}>3D模型</div>
          </div>
        )}
        
        {/* 选中指示器 */}
        {isSelected && (
          <div style={{
            position: 'absolute',
            top: '8px',
            right: '8px',
            width: '24px',
            height: '24px',
            backgroundColor: '#4CAF50',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontSize: '14px'
          }}>
            ✓
          </div>
        )}
        
        {/* 缓存状态指示器 */}
        {thumbnailUrl && isFromCache && (
          <div style={{
            position: 'absolute',
            top: '8px',
            left: '8px',
            padding: '2px 6px',
            backgroundColor: 'rgba(76, 175, 80, 0.8)',
            borderRadius: '10px',
            fontSize: '10px',
            color: 'white'
          }}>
            缓存
          </div>
        )}
      </div>
      
      {/* 模型信息 */}
      <div>
        <h4 style={{
          margin: '0 0 8px 0',
          fontSize: '16px',
          color: '#fff',
          fontWeight: 'bold'
        }}>
          {model.name}
        </h4>
        
        {model.description && (
          <p style={{
            margin: '0 0 8px 0',
            fontSize: '12px',
            color: '#bbb',
            lineHeight: '1.4'
          }}>
            {model.description}
          </p>
        )}
        
        {model.tags && model.tags.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
            {model.tags.map((tag, index) => (
              <span
                key={index}
                style={{
                  fontSize: '10px',
                  padding: '2px 6px',
                  backgroundColor: '#444',
                  color: '#ccc',
                  borderRadius: '10px'
                }}
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// 主要的模型选择器组件
function ModelSelector({ onModelSelect, selectedModelId, onScreensaverMode }) {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [thumbnails, setThumbnails] = useState({});
  const [generatingThumbnails, setGeneratingThumbnails] = useState(new Set());
  const [thumbnailQueue, setThumbnailQueue] = useState([]);
  const [isProcessingQueue, setIsProcessingQueue] = useState(false);
  const [webglErrorCount, setWebglErrorCount] = useState(0);
  
  // 最大同时生成缩略图数量（减少到1以提高稳定性）
  const MAX_CONCURRENT_THUMBNAILS = 1;
  const MAX_WEBGL_ERRORS = 3; // 最大WebGL错误次数

  // 加载模型列表
  const loadModels = async () => {
    try {
      setLoading(true);
      const modelList = await getModelList();
      
      // 检查模型文件是否存在
      const validModels = [];
      for (const model of modelList) {
        const modelUrl = getModelUrlFromConfig(model);
        const exists = await checkModelExists(modelUrl);
        if (exists) {
          validModels.push(model);
        } else {
          console.warn(`模型文件不存在: ${modelUrl}`);
        }
      }
      
      setModels(validModels);
      
      // 加载缓存的缩略图
      const cachedThumbnails = {};
      validModels.forEach(model => {
        const cachedUrl = thumbnailCache.getCachedThumbnail(model.id, model.fileName);
        if (cachedUrl) {
          cachedThumbnails[model.id] = cachedUrl;
        }
      });
      
      if (Object.keys(cachedThumbnails).length > 0) {
        setThumbnails(cachedThumbnails);
        console.log(`加载了 ${Object.keys(cachedThumbnails).length} 个缓存缩略图`);
      }
      
      // 开始生成缩略图（只有在WebGL错误不多时）
      if (webglErrorCount < MAX_WEBGL_ERRORS) {
        validModels.forEach(model => {
          // 只为没有缩略图和缓存的模型生成缩略图
          if (!model.thumbnail && !cachedThumbnails[model.id]) {
            generateThumbnailForModel(model);
          }
        });
      } else {
        console.warn('因WebGL错误过多，跳过缩略图生成');
      }
      
    } catch (err) {
      setError('加载模型列表失败: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // 刷新模型列表
  const refreshModels = () => {
    setModels([]);
    setThumbnails({});
    setGeneratingThumbnails(new Set());
    setThumbnailQueue([]);
    setWebglErrorCount(0); // 重置错误计数
    setError(null);
    loadModels();
  };

  useEffect(() => {
    loadModels();
  }, []);

  // 缩略图队列处理
  const processNextInQueue = React.useCallback(() => {
    if (isProcessingQueue || generatingThumbnails.size >= MAX_CONCURRENT_THUMBNAILS) {
      return;
    }
    
    if (thumbnailQueue.length > 0) {
      setIsProcessingQueue(true);
      const nextModel = thumbnailQueue[0];
      setThumbnailQueue(prev => prev.slice(1));
      
      setGeneratingThumbnails(prev => new Set([...prev, nextModel.id]));
      setIsProcessingQueue(false);
    }
  }, [isProcessingQueue, generatingThumbnails.size, thumbnailQueue]);
  
  // 监听队列变化
  React.useEffect(() => {
    processNextInQueue();
  }, [processNextInQueue]);

  // 生成模型缩略图
  const generateThumbnailForModel = (model) => {
    if (generatingThumbnails.has(model.id) || thumbnails[model.id]) {
      return; // 已在生成或已存在
    }
    
    if (generatingThumbnails.size < MAX_CONCURRENT_THUMBNAILS) {
      setGeneratingThumbnails(prev => new Set([...prev, model.id]));
    } else {
      // 添加到队列
      setThumbnailQueue(prev => {
        if (!prev.find(m => m.id === model.id)) {
          return [...prev, model];
        }
        return prev;
      });
    }
  };

  // 处理缩略图生成完成
  const handleThumbnailGenerated = (modelId, thumbnailUrl) => {
    setThumbnails(prev => ({ ...prev, [modelId]: thumbnailUrl }));
    setGeneratingThumbnails(prev => {
      const newSet = new Set(prev);
      newSet.delete(modelId);
      return newSet;
    });
    
    // 保存到缓存
    const model = models.find(m => m.id === modelId);
    if (model) {
      thumbnailCache.saveThumbnailToCache(modelId, model.fileName, thumbnailUrl);
    }
    
    // 处理下一个队列中的任务
    setTimeout(processNextInQueue, 100);
  };
  
  // 处理缩略图生成错误
  const handleThumbnailError = (modelId) => {
    setGeneratingThumbnails(prev => {
      const newSet = new Set(prev);
      newSet.delete(modelId);
      return newSet;
    });
    
    // 增加WebGL错误计数
    setWebglErrorCount(prev => prev + 1);
    
    // 如果错误太多，暂停缩略图生成
    if (webglErrorCount >= MAX_WEBGL_ERRORS) {
      console.warn('检测到过多WebGL错误，暂停缩略图生成');
      setThumbnailQueue([]);
      return;
    }
    
    // 处理下一个队列中的任务
    setTimeout(processNextInQueue, 500); // 增加延迟时间
  };

  // 处理模型选择
  const handleModelSelect = (model) => {
    const modelUrl = getModelUrlFromConfig(model);
    if (onModelSelect) {
      onModelSelect(model, modelUrl);
    }
  };

  if (loading) {
    return (
      <div style={{
        padding: '40px',
        textAlign: 'center',
        color: '#888'
      }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚡</div>
        <div>正在加载模型列表...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{
        padding: '40px',
        textAlign: 'center',
        color: '#ff6b6b'
      }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>❌</div>
        <div>{error}</div>
        <div style={{ marginTop: '16px', fontSize: '14px', color: '#999' }}>
          请确保 public/models 文件夹中有GLB文件
        </div>
      </div>
    );
  }

  if (models.length === 0) {
    return (
      <div style={{
        padding: '40px',
        textAlign: 'center',
        color: '#888'
      }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>📁</div>
        <div>没有找到可用的模型文件</div>
        <div style={{ marginTop: '16px', fontSize: '14px', color: '#999' }}>
          请在 public/models 文件夹中添加GLB文件，并更新 modelService.js 配置
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <h2 style={{ 
          margin: 0, 
          color: '#4CAF50',
          fontSize: '20px'
        }}>
          选择模型 ({models.length})
        </h2>
        
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            style={{
              padding: '6px 12px',
              backgroundColor: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
            onClick={refreshModels}
            disabled={loading}
          >
            🔄 {loading ? '扫描中...' : '刷新'}
          </button>
          
          <button
            style={{
              padding: '6px 12px',
              backgroundColor: '#9c27b0',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
            onClick={() => onScreensaverMode && onScreensaverMode(models)}
            disabled={loading || models.length === 0}
            title="启动屏保模式 - 随机播放模型库中的模型"
          >
            🌙 屏保
          </button>
          
          <button
            style={{
              padding: '6px 12px',
              backgroundColor: '#ff9800',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
            onClick={() => {
              thumbnailCache.clearAllCache();
              setThumbnails({});
              // 重新生成缩略图
              models.forEach(model => {
                if (!model.thumbnail) {
                  generateThumbnailForModel(model);
                }
              });
            }}
            title="清除所有缩略图缓存并重新生成"
          >
            🗑️ 清缓存
          </button>
        </div>
      </div>
      
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
        gap: '16px',
        maxHeight: 'calc(100vh - 200px)',
        overflowY: 'auto'
      }}>
        {models.map((model) => {
          const cachedThumbnail = thumbnailCache.getCachedThumbnail(model.id, model.fileName);
          const displayThumbnail = thumbnails[model.id] || cachedThumbnail;
          
          return (
            <ModelCard
              key={model.id}
              model={model}
              isSelected={selectedModelId === model.id}
              onSelect={handleModelSelect}
              thumbnailUrl={displayThumbnail}
              isGeneratingThumbnail={generatingThumbnails.has(model.id)}
              isFromCache={!!cachedThumbnail && !thumbnails[model.id]}
            />
          );
        })}
      </div>
      
      {/* 隐藏的缩略图生成器 */}
      {models.map((model) => (
        generatingThumbnails.has(model.id) && (
          <ThumbnailGenerator
            key={model.id}
            modelUrl={getModelUrlFromConfig(model)}
            onGenerated={(thumbnailUrl) => handleThumbnailGenerated(model.id, thumbnailUrl)}
            onError={() => handleThumbnailError(model.id)}
          />
        )
      ))}
    </div>
  );
}

export default ModelSelector;
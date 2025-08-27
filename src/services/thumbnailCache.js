// 缩略图缓存服务
class ThumbnailCache {
  constructor() {
    this.cachePrefix = 'glb_thumbnail_';
    this.maxCacheSize = 50; // 最大缓存数量
    this.maxCacheAge = 7 * 24 * 60 * 60 * 1000; // 7天过期时间
  }

  // 生成缓存键
  generateCacheKey(modelId, modelFileName) {
    // 使用模型ID和文件名生成唯一键
    return `${this.cachePrefix}${modelId}_${modelFileName}`;
  }

  // 检查缓存是否存在且未过期
  hasCachedThumbnail(modelId, modelFileName) {
    try {
      const cacheKey = this.generateCacheKey(modelId, modelFileName);
      const cached = localStorage.getItem(cacheKey);
      
      if (!cached) {
        return false;
      }

      const parsedCache = JSON.parse(cached);
      const now = Date.now();
      
      // 检查是否过期
      if (now - parsedCache.timestamp > this.maxCacheAge) {
        localStorage.removeItem(cacheKey);
        return false;
      }

      return true;
    } catch (error) {
      console.warn('检查缓存失败:', error);
      return false;
    }
  }

  // 获取缓存的缩略图
  getCachedThumbnail(modelId, modelFileName) {
    try {
      const cacheKey = this.generateCacheKey(modelId, modelFileName);
      const cached = localStorage.getItem(cacheKey);
      
      if (!cached) {
        return null;
      }

      const parsedCache = JSON.parse(cached);
      const now = Date.now();
      
      // 检查是否过期
      if (now - parsedCache.timestamp > this.maxCacheAge) {
        localStorage.removeItem(cacheKey);
        return null;
      }

      return parsedCache.thumbnailUrl;
    } catch (error) {
      console.warn('获取缓存失败:', error);
      return null;
    }
  }

  // 保存缩略图到缓存
  saveThumbnailToCache(modelId, modelFileName, thumbnailUrl) {
    try {
      const cacheKey = this.generateCacheKey(modelId, modelFileName);
      const cacheData = {
        thumbnailUrl,
        timestamp: Date.now(),
        modelId,
        modelFileName
      };

      localStorage.setItem(cacheKey, JSON.stringify(cacheData));
      
      // 清理过期缓存
      this.cleanExpiredCache();
      
      console.log(`缓存缩略图: ${modelFileName}`);
    } catch (error) {
      // 如果localStorage满了，清理一些缓存后重试
      if (error.name === 'QuotaExceededError') {
        this.cleanOldCache();
        try {
          localStorage.setItem(cacheKey, JSON.stringify(cacheData));
        } catch (retryError) {
          console.warn('缓存存储失败:', retryError);
        }
      } else {
        console.warn('保存缓存失败:', error);
      }
    }
  }

  // 清理过期的缓存
  cleanExpiredCache() {
    try {
      const now = Date.now();
      const keysToRemove = [];

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(this.cachePrefix)) {
          try {
            const cached = JSON.parse(localStorage.getItem(key));
            if (now - cached.timestamp > this.maxCacheAge) {
              keysToRemove.push(key);
            }
          } catch (error) {
            // 如果解析失败，也删除这个无效的缓存
            keysToRemove.push(key);
          }
        }
      }

      keysToRemove.forEach(key => localStorage.removeItem(key));
      
      if (keysToRemove.length > 0) {
        console.log(`清理了 ${keysToRemove.length} 个过期缓存`);
      }
    } catch (error) {
      console.warn('清理过期缓存失败:', error);
    }
  }

  // 清理最旧的缓存（当存储空间不足时）
  cleanOldCache() {
    try {
      const thumbnailCaches = [];

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(this.cachePrefix)) {
          try {
            const cached = JSON.parse(localStorage.getItem(key));
            thumbnailCaches.push({ key, timestamp: cached.timestamp });
          } catch (error) {
            // 如果解析失败，也删除这个无效的缓存
            localStorage.removeItem(key);
          }
        }
      }

      // 按时间戳排序，删除最旧的一半
      thumbnailCaches.sort((a, b) => a.timestamp - b.timestamp);
      const toRemove = thumbnailCaches.slice(0, Math.floor(thumbnailCaches.length / 2));
      
      toRemove.forEach(item => localStorage.removeItem(item.key));
      
      console.log(`清理了 ${toRemove.length} 个旧缓存以释放空间`);
    } catch (error) {
      console.warn('清理旧缓存失败:', error);
    }
  }

  // 清除特定模型的缓存
  removeThumbnailCache(modelId, modelFileName) {
    try {
      const cacheKey = this.generateCacheKey(modelId, modelFileName);
      localStorage.removeItem(cacheKey);
    } catch (error) {
      console.warn('删除缓存失败:', error);
    }
  }

  // 清除所有缩略图缓存
  clearAllCache() {
    try {
      const keysToRemove = [];

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(this.cachePrefix)) {
          keysToRemove.push(key);
        }
      }

      keysToRemove.forEach(key => localStorage.removeItem(key));
      console.log(`清除了所有缩略图缓存 (${keysToRemove.length} 个)`);
    } catch (error) {
      console.warn('清除所有缓存失败:', error);
    }
  }

  // 获取缓存统计信息
  getCacheStats() {
    try {
      let count = 0;
      let totalSize = 0;

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(this.cachePrefix)) {
          count++;
          const value = localStorage.getItem(key);
          totalSize += key.length + (value ? value.length : 0);
        }
      }

      return {
        count,
        totalSize,
        maxSize: this.maxCacheSize,
        maxAge: this.maxCacheAge
      };
    } catch (error) {
      console.warn('获取缓存统计失败:', error);
      return { count: 0, totalSize: 0, maxSize: this.maxCacheSize, maxAge: this.maxCacheAge };
    }
  }
}

// 创建单例实例
const thumbnailCache = new ThumbnailCache();

export default thumbnailCache;
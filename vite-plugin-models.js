import fs from 'fs';
import path from 'path';

export function modelsPlugin() {
  return {
    name: 'models-plugin',
    configureServer(server) {
      server.middlewares.use('/api/models', (req, res, next) => {
        if (req.method === 'GET') {
          try {
            const modelsDir = path.join(process.cwd(), 'public', 'models');
            
            // 检查models文件夹是否存在
            if (!fs.existsSync(modelsDir)) {
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify([]));
              return;
            }
            
            // 读取文件夹内容
            const files = fs.readdirSync(modelsDir);
            
            // 过滤出GLB文件
            const glbFiles = files.filter(file => 
              file.toLowerCase().endsWith('.glb') && 
              fs.statSync(path.join(modelsDir, file)).isFile()
            );
            
            // 按文件名排序
            glbFiles.sort();
            
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(glbFiles));
          } catch (error) {
            console.error('扫描models文件夹时出错:', error);
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: '扫描文件夹失败' }));
          }
        } else {
          next();
        }
      });
    }
  };
}
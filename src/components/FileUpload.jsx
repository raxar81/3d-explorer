import React, { useRef, useState } from 'react';

function FileUpload({ onFileSelect, isLoading }) {
  const fileInputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState('');

  // 处理文件选择
  const handleFileSelect = (file) => {
    if (!file) return;
    
    // 检查文件类型
    const fileExtension = file.name.toLowerCase().split('.').pop();
    if (fileExtension !== 'glb') {
      alert('请选择GLB格式的文件');
      return;
    }
    
    // 创建文件URL
    const fileUrl = URL.createObjectURL(file);
    setFileName(file.name);
    
    if (onFileSelect) {
      onFileSelect(fileUrl, file);
    }
  };

  // 文件输入变化事件
  const handleInputChange = (event) => {
    const file = event.target.files[0];
    handleFileSelect(file);
  };

  // 拖拽事件处理
  const handleDragOver = (event) => {
    event.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragOver(false);
    
    const files = event.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  // 点击选择文件
  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div style={{ padding: '20px', backgroundColor: '#2a2a2a', borderRadius: '8px' }}>
      <div
        style={{
          border: `2px dashed ${dragOver ? '#4CAF50' : '#666'}`,
          borderRadius: '8px',
          padding: '30px',
          textAlign: 'center',
          cursor: 'pointer',
          backgroundColor: dragOver ? 'rgba(76, 175, 80, 0.1)' : 'transparent',
          transition: 'all 0.3s ease',
          color: '#fff'
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".glb"
          onChange={handleInputChange}
          style={{ display: 'none' }}
        />
        
        {isLoading ? (
          <div>
            <div style={{ fontSize: '18px', marginBottom: '10px' }}>
              正在加载模型...
            </div>
            <div style={{ fontSize: '14px', opacity: 0.7 }}>
              {fileName}
            </div>
          </div>
        ) : (
          <div>
            <div style={{ fontSize: '48px', marginBottom: '15px' }}>📁</div>
            <div style={{ fontSize: '18px', marginBottom: '10px' }}>
              {fileName || '拖拽GLB文件到这里，或点击选择文件'}
            </div>
            <div style={{ fontSize: '14px', opacity: 0.7 }}>
              支持的格式：.glb
            </div>
            {fileName && (
              <button
                style={{
                  marginTop: '15px',
                  padding: '8px 16px',
                  backgroundColor: '#ff6b6b',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setFileName('');
                  if (onFileSelect) {
                    onFileSelect(null, null);
                  }
                }}
              >
                清除文件
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default FileUpload;
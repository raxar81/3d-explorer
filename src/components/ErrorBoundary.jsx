import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    // 更新 state 使下一次渲染能够显示降级后的 UI
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // 记录错误信息
    console.warn('3D组件错误:', error, errorInfo);
    this.setState({
      error,
      errorInfo
    });
  }

  render() {
    if (this.state.hasError) {
      // 显示自定义的错误UI
      return (
        <div style={{
          padding: '20px',
          backgroundColor: '#2a2a2a',
          borderRadius: '8px',
          color: '#fff',
          textAlign: 'center',
          border: '1px solid #ff6b6b'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
          <h3 style={{ margin: '0 0 10px 0', color: '#ff6b6b' }}>
            3D渲染错误
          </h3>
          <p style={{ margin: '0 0 15px 0', opacity: 0.8 }}>
            {this.props.fallbackMessage || '3D组件渲染时发生错误，可能是由于网络问题或资源加载失败。'}
          </p>
          {this.props.showRetry && (
            <button
              style={{
                padding: '8px 16px',
                backgroundColor: '#4CAF50',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
              onClick={() => {
                this.setState({ hasError: false, error: null, errorInfo: null });
                if (this.props.onRetry) {
                  this.props.onRetry();
                }
              }}
            >
              重试
            </button>
          )}
          {process.env.NODE_ENV === 'development' && this.state.error && (
            <details style={{ marginTop: '15px', textAlign: 'left' }}>
              <summary style={{ cursor: 'pointer', color: '#4CAF50' }}>
                查看错误详情
              </summary>
              <pre style={{ 
                fontSize: '12px', 
                background: '#1a1a1a', 
                padding: '10px', 
                borderRadius: '4px',
                overflow: 'auto',
                marginTop: '10px'
              }}>
                {this.state.error && this.state.error.toString()}
                {this.state.errorInfo.componentStack}
              </pre>
            </details>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
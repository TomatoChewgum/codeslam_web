import React, { useState, useEffect } from 'react';
import CryptoJS from 'crypto-js';
import MarkdownIt from 'markdown-it';
const { Octokit } = require('@octokit/rest');

// ====================== 【这里改你自己的GitHub信息！】======================
const GITHUB_CONFIG = {
  OWNER: "TomatoChewgum",
  REPO: "codeslam_web",
  TOKEN: "",
  ACCESS_PWD: "123456"
};
// ==========================================================================

// 加密/解密工具（AES）
const encryptText = (text, secret) => CryptoJS.AES.encrypt(text, secret).toString();
const decryptText = (cipher, secret) => {
  try {
    return CryptoJS.AES.decrypt(cipher, secret).toString(CryptoJS.enc.Utf8);
  } catch (e) { return null; }
};

// Markdown解析器
const md = new MarkdownIt({
  breaks: true,
  linkify: true,
  typographer: true
});

// GitHub API实例
const octokit = new Octokit({ auth: GITHUB_CONFIG.TOKEN });

function App() {
  // 登录状态
  const [loginPwd, setLoginPwd] = useState('');
  const [isLogin, setIsLogin] = useState(false);
  // 知识库目录
  const [folders, setFolders] = useState([
    { name: "SLAM核心算法", articles: [] },
    { name: "C++/Python实战", articles: [] },
    { name: "智驾工程落地", articles: [] },
    { name: "个人笔记", articles: [] }
  ]);
  const [activeFolder, setActiveFolder] = useState(0);
  // 文章编辑
  const [artTitle, setArtTitle] = useState('');
  const [artContent, setArtContent] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  // 预览
  const [previewHtml, setPreviewHtml] = useState('');

  // 监听Markdown内容变化，实时预览
  useEffect(() => {
    setPreviewHtml(md.render(artContent));
  }, [artContent]);

  // 本地缓存登录状态（加密）
  useEffect(() => {
    const localAuth = localStorage.getItem('blog_auth_slam');
    if (localAuth && decryptText(localAuth, GITHUB_CONFIG.ACCESS_PWD) === 'auth_ok') {
      setIsLogin(true);
    }
  }, []);

  // 密码登录验证
  const handleLogin = () => {
    if (loginPwd === GITHUB_CONFIG.ACCESS_PWD) {
      setIsLogin(true);
      // 加密存储登录状态，关闭页面重新打开不用再输密码
      localStorage.setItem('blog_auth_slam', encryptText('auth_ok', GITHUB_CONFIG.ACCESS_PWD));
    } else {
      alert('密码错误！请重新输入');
      setLoginPwd('');
    }
  };

  // 一键发布文章到GitHub
  const publishToGithub = async () => {
    if (!artTitle.trim() || !artContent.trim()) {
      alert('标题和内容不能为空！');
      return;
    }
    // 处理文件名：时间戳+标题，避免重复
    const fileName = `${Date.now()}_${artTitle.replace(/[\/:*?"<>|]/g, '_')}.md`;
    // 处理文件路径：按选中的目录分类存储
    const fileDir = folders[activeFolder].name.replace(/\s/g, '_');
    const filePath = `articles/${fileDir}/${fileName}`;
    // 私密文章则加密内容，公开文章直接存
    const finalContent = isPrivate 
      ? encryptText(artContent, GITHUB_CONFIG.ACCESS_PWD) 
      : artContent;
    // 内容转base64（GitHub API要求）
    const contentBase64 = btoa(unescape(encodeURIComponent(finalContent)));

    try {
      // 调用GitHub API创建/更新文件
      await octokit.repos.createOrUpdateFileContents({
        owner: GITHUB_CONFIG.OWNER,
        repo: GITHUB_CONFIG.REPO,
        path: filePath,
        message: `发布文章：${artTitle} | 目录：${folders[activeFolder].name} | 私密：${isPrivate ? '是' : '否'}`,
        content: contentBase64,
        branch: 'master' // 你的仓库主分支，一般是main/master
      });
      alert(`发布成功！\n文件已上传到GitHub：${filePath}\n网站即将自动更新`);
      // 发布后清空编辑框
      setArtTitle('');
      setArtContent('');
      setIsPrivate(false);
    } catch (error) {
      console.error('发布失败：', error);
      alert(`发布失败！\n请检查GitHub信息是否正确\n或Token是否有repo权限`);
    }
  };

  // 退出登录
  const handleLogout = () => {
    setIsLogin(false);
    localStorage.removeItem('blog_auth_slam');
    setLoginPwd('');
  };

  // 未登录：显示密码登录页
  if (!isLogin) {
    return (
      <div style={styles.loginContainer}>
        <div style={styles.loginCard}>
          <h2 style={styles.loginTitle}>SLAM博客管理后台</h2>
          <input
            type="password"
            placeholder="请输入访问密码"
            value={loginPwd}
            onChange={(e) => setLoginPwd(e.target.value)}
            style={styles.loginInput}
            onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
          />
          <button onClick={handleLogin} style={styles.loginBtn}>登录后台</button>
        </div>
      </div>
    );
  }

  // 已登录：显示编辑+发布界面
  return (
    <div style={styles.appContainer}>
      <div style={styles.header}>
        <h1>SLAM知识库 - 在线编辑发布</h1>
        <button onClick={handleLogout} style={styles.logoutBtn}>退出登录</button>
      </div>

      <div style={styles.mainContent}>
        {/* 左侧：知识库目录 */}
        <div style={styles.folderSidebar}>
          <h3 style={styles.folderTitle}>📂 知识库目录</h3>
          {folders.map((folder, idx) => (
            <button
              key={idx}
              style={{
                ...styles.folderBtn,
                ...(idx === activeFolder && styles.activeFolderBtn)
              }}
              onClick={() => setActiveFolder(idx)}
            >
              {folder.name}
            </button>
          ))}
        </div>

        {/* 右侧：编辑+预览 */}
        <div style={styles.editPreview}>
          {/* 文章编辑区 */}
          <div style={styles.editArea}>
            <input
              type="text"
              placeholder="请输入文章标题"
              value={artTitle}
              onChange={(e) => setArtTitle(e.target.value)}
              style={styles.titleInput}
            />
            <textarea
              placeholder="请用Markdown编写文章（支持代码、标题、列表等）"
              value={artContent}
              onChange={(e) => setArtContent(e.target.value)}
              style={styles.contentTextarea}
              rows={15}
            />
            <div style={styles.optionBar}>
              <label style={styles.privateLabel}>
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={() => setIsPrivate(!isPrivate)}
                />
                🔒 设为私密文章（内容加密存储）
              </label>
              <button onClick={publishToGithub} style={styles.publishBtn}>
                🚀 一键发布到GitHub
              </button>
            </div>
          </div>

          {/* Markdown实时预览区 */}
          <div style={styles.previewArea}>
            <h3 style={styles.previewTitle}>📖 实时预览</h3>
            <div
              style={styles.previewContent}
              dangerouslySetInnerHTML={{ __html: previewHtml || '<p>请编写内容，实时预览在这里显示</p>' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// 页面样式（内置，不用额外写CSS文件）
const styles = {
  loginContainer: {
    width: '100vw',
    height: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f7fa'
  },
  loginCard: {
    width: '380px',
    padding: '40px',
    backgroundColor: 'white',
    borderRadius: '10px',
    boxShadow: '0 2px 16px rgba(0,0,0,0.1)'
  },
  loginTitle: {
    textAlign: 'center',
    color: '#2c3e50',
    marginBottom: '30px'
  },
  loginInput: {
    width: '100%',
    padding: '12px 16px',
    borderRadius: '6px',
    border: '1px solid #e5e7eb',
    fontSize: '16px',
    marginBottom: '20px'
  },
  loginBtn: {
    width: '100%',
    padding: '12px',
    backgroundColor: '#27ae60',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '16px',
    cursor: 'pointer'
  },
  appContainer: {
    width: '100%',
    minHeight: '100vh',
    backgroundColor: '#f5f7fa',
    paddingBottom: '50px'
  },
  header: {
    backgroundColor: '#2c3e50',
    color: 'white',
    padding: '16px 40px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  },
  logoutBtn: {
    padding: '8px 16px',
    backgroundColor: '#e74c3c',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer'
  },
  mainContent: {
    display: 'flex',
    gap: '20px',
    padding: '30px 40px',
    maxWidth: '1600px',
    margin: '0 auto'
  },
  folderSidebar: {
    width: '260px',
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '20px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
  },
  folderTitle: {
    color: '#2c3e50',
    marginBottom: '20px',
    fontSize: '18px',
    borderBottom: '1px solid #f1f1f1',
    paddingBottom: '10px'
  },
  folderBtn: {
    width: '100%',
    padding: '12px 16px',
    textAlign: 'left',
    border: '1px solid #e5e7eb',
    borderRadius: '6px',
    backgroundColor: 'white',
    cursor: 'pointer',
    marginBottom: '10px',
    fontSize: '16px'
  },
  activeFolderBtn: {
    backgroundColor: '#3498db',
    color: 'white',
    borderColor: '#3498db'
  },
  editPreview: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  editArea: {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '25px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
  },
  titleInput: {
    width: '100%',
    padding: '12px 16px',
    fontSize: '18px',
    border: '1px solid #e5e7eb',
    borderRadius: '6px',
    marginBottom: '20px',
    outline: 'none',
    boxSizing: 'border-box'
  },
  contentTextarea: {
    width: '100%',
    padding: '12px 16px',
    fontSize: '16px',
    border: '1px solid #e5e7eb',
    borderRadius: '6px',
    resize: 'vertical',
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'Consolas, Monaco, monospace'
  },
  optionBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '20px'
  },
  privateLabel: {
    fontSize: '14px',
    color: '#666'
  },
  publishBtn: {
    padding: '10px 24px',
    backgroundColor: '#27ae60',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '16px',
    cursor: 'pointer'
  },
  previewArea: {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '25px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    minHeight: '400px'
  },
  previewTitle: {
    color: '#2c3e50',
    marginBottom: '20px',
    fontSize: '18px',
    borderBottom: '1px solid #f1f1f1',
    paddingBottom: '10px'
  },
  previewContent: {
    fontSize: '16px',
    lineHeight: '1.8',
    color: '#333'
  }
};

export default App;
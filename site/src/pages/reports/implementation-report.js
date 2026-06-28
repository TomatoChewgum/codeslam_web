import React, {useState} from 'react';
import Layout from '@theme/Layout';

const tabs = [
  {id: 'architecture', label: '架构'},
  {id: 'features', label: '功能'},
  {id: 'workflow', label: '发布流程'},
];

const boxStyle = {
  border: '1px solid #e6e8ee',
  borderRadius: 12,
  padding: 18,
  background: '#fff',
};

export default function ImplementationReport() {
  const [active, setActive] = useState('architecture');
  return (
    <Layout title="实施报告" description="知识库重构实施报告">
      <main
        style={{
          maxWidth: 'var(--codeslam-layout-max-width, 1280px)',
          margin: '24px auto',
          padding: '0 var(--codeslam-layout-padding-x, 24px) 36px',
        }}>
        <section style={{...boxStyle, marginBottom: 14}}>
          <h1 style={{marginTop: 0}}>GitHub Pages 知识库重构报告</h1>
          <p>报告聚焦目录模型、站点样式、后台编辑与发布链路，便于后续维护与扩展。</p>
        </section>
        <section style={boxStyle}>
          <div style={{display: 'flex', gap: 8, marginBottom: 14}}>
            {tabs.map((tab) => (
              <button
                key={tab.id}
                className="button button--sm"
                style={{opacity: active === tab.id ? 1 : 0.7}}
                onClick={() => setActive(tab.id)}>
                {tab.label}
              </button>
            ))}
          </div>
          {active === 'architecture' && (
            <ul>
              <li>
                <code>site/books/&lt;bookRoot&gt;/&lt;section&gt;/&lt;文章&gt;.md</code>：顶层目录为一本
                book；其下子目录为分类（列表）；首页由插件汇总 book 与文章卡片。
              </li>
              <li><code>sidebars.js</code> 动态读取 book 配置并生成侧边栏。</li>
              <li>路由统一在 <code>/books/</code> 下，适配 GitHub Pages。</li>
            </ul>
          )}
          {active === 'features' && (
            <ul>
              <li>首页 + 文档页采用简洁风格，接近目标参考站结构。</li>
              <li>文档页与 <code>/compose</code> 支持就地编辑、实时预览、本地草稿与可选 GitHub 推送。</li>
              <li>首页专栏支持本机重命名、隐藏与新建；撰写页按专栏与分类生成路径。</li>
            </ul>
          )}
          {active === 'workflow' && (
            <ul>
              <li>页内编辑 / 撰写页 -> 本地草稿；可选 GitHub API 提交到仓库分支。</li>
              <li>仓库更新 -> GitHub Pages 构建 -> 站点自动更新。</li>
            </ul>
          )}
        </section>
      </main>
    </Layout>
  );
}

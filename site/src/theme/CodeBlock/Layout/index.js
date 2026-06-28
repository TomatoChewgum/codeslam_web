/**
 * Swizzled: 无 title 时根据语言显示标签（如 Python、C++）；有 title 时显示文件名。
 */
import React from 'react';
import clsx from 'clsx';
import {useCodeBlockContext} from '@docusaurus/theme-common/internal';
import Container from '@theme/CodeBlock/Container';
import Title from '@theme/CodeBlock/Title';
import Content from '@theme/CodeBlock/Content';
import Buttons from '@theme/CodeBlock/Buttons';
import styles from './styles.module.css';

const LANG_LABELS = {
  js: 'JavaScript',
  javascript: 'JavaScript',
  mjs: 'JavaScript',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  jsx: 'JSX',
  tsx: 'TSX',
  py: 'Python',
  python: 'Python',
  bash: 'Bash',
  sh: 'Shell',
  shell: 'Shell',
  zsh: 'Zsh',
  cpp: 'C++',
  cxx: 'C++',
  cc: 'C++',
  hpp: 'C++',
  h: 'C/C++ Header',
  c: 'C',
  cs: 'C#',
  csharp: 'C#',
  json: 'JSON',
  md: 'Markdown',
  markdown: 'Markdown',
  yaml: 'YAML',
  yml: 'YAML',
  xml: 'XML',
  html: 'HTML',
  css: 'CSS',
  scss: 'SCSS',
  rust: 'Rust',
  rs: 'Rust',
  go: 'Go',
  java: 'Java',
  kt: 'Kotlin',
  kotlin: 'Kotlin',
  swift: 'Swift',
  rb: 'Ruby',
  ruby: 'Ruby',
  php: 'PHP',
  sql: 'SQL',
  diff: 'Diff',
};

function formatLanguageLabel(language) {
  if (!language || language === 'text') {
    return null;
  }
  const key = language.toLowerCase();
  if (LANG_LABELS[key]) {
    return LANG_LABELS[key];
  }
  return language.charAt(0).toUpperCase() + language.slice(1);
}

export default function CodeBlockLayout({className}) {
  const {metadata} = useCodeBlockContext();
  const langLabel = formatLanguageLabel(metadata.language);
  const showLangOnly = !metadata.title && langLabel;
  const showBar = Boolean(metadata.title || showLangOnly);

  return (
    <Container
      as="div"
      className={clsx(
        className,
        metadata.className,
        'vscode-style-code-block',
      )}>
      {showBar && (
        <div className={styles.codeBlockTitle} data-code-block-heading>
          <Title>
            {metadata.title ? (
              metadata.title
            ) : (
              <span className={styles.codeBlockLangBadge}>{langLabel}</span>
            )}
          </Title>
        </div>
      )}
      <div className={styles.codeBlockContent}>
        <Content />
        <Buttons />
      </div>
    </Container>
  );
}

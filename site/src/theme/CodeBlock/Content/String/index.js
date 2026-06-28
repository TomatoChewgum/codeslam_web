/**
 * Swizzled：与官方文档一致，行号通过在围栏元数据写 `showLineNumbers` 开启
 * （https://docusaurus.io/zh-CN/docs/markdown-features/code-blocks#line-numbers）。
 * `c++` 等别名映射到 Prism 支持的 `cpp`，避免退化为纯文本。
 */
import React from 'react';
import {useThemeConfig} from '@docusaurus/theme-common';
import {
  CodeBlockContextProvider,
  createCodeBlockMetadata,
  useCodeWordWrap,
  parseLanguage,
} from '@docusaurus/theme-common/internal';
import CodeBlockLayout from '@theme/CodeBlock/Layout';

/** MD 里常写 ```c++，Prism 只认 cpp，否则退化为 text → 无高亮、无顶栏 */
function normalizeFenceLanguage(language) {
  if (!language) {
    return undefined;
  }
  const key = String(language).toLowerCase();
  const aliases = {
    'c++': 'cpp',
    cplusplus: 'cpp',
    cxx: 'cpp',
  };
  return aliases[key] ?? language;
}

function useCodeBlockMetadata(props) {
  const {prism} = useThemeConfig();
  const rawLang =
    props.language ?? parseLanguage(props.className ?? '') ?? undefined;
  return createCodeBlockMetadata({
    code: props.children,
    className: props.className,
    metastring: props.metastring,
    magicComments: prism.magicComments,
    defaultLanguage: prism.defaultLanguage,
    language: normalizeFenceLanguage(rawLang),
    title: props.title,
    showLineNumbers: props.showLineNumbers,
  });
}

export default function CodeBlockString(props) {
  const metadata = useCodeBlockMetadata(props);
  const wordWrap = useCodeWordWrap();
  return (
    <CodeBlockContextProvider metadata={metadata} wordWrap={wordWrap}>
      <CodeBlockLayout />
    </CodeBlockContextProvider>
  );
}

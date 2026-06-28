import React from 'react';
import {useLocation} from '@docusaurus/router';
import OriginalFooter from '@theme-original/Footer';

/**
 * 文档路由下隐藏大页脚，更接近常见「纯文档中心」布局（参考目标站简洁观感）。
 * 首页等非 /books 路径仍保留页脚，避免落地页过于空。
 */
export default function Footer(props) {
  const {pathname} = useLocation();
  if (pathname.includes('/books/')) {
    return null;
  }
  return <OriginalFooter {...props} />;
}

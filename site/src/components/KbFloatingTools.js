import React from 'react';
import clsx from 'clsx';
import {useKbUiMode} from '@site/src/context/KbUiModeContext';
import styles from './KbFloatingTools.module.css';

export default function KbFloatingTools() {
  const {mode, setMode} = useKbUiMode();

  return (
    <div className={styles.panel} aria-label="站点模式">
      <div className={styles.toggleGroup} role="group">
        <button
          type="button"
          className={clsx(styles.toggleBtn, mode === 'read' && styles.toggleBtnActive)}
          aria-pressed={mode === 'read'}
          onClick={() => setMode('read')}>
          阅读
        </button>
        <button
          type="button"
          className={clsx(styles.toggleBtn, mode === 'edit' && styles.toggleBtnActive)}
          aria-pressed={mode === 'edit'}
          onClick={() => setMode('edit')}>
          编辑
        </button>
      </div>
      <p className={styles.hint}>
        {mode === 'read'
          ? '隐藏侧栏管理与文档「编辑」按钮，专注阅读。'
          : '显示专栏 / 分类 / 文章管理与拖拽排序。'}
      </p>
    </div>
  );
}

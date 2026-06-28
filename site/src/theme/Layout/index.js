import React from 'react';
import OriginalLayout from '@theme-original/Layout';
import {KbUiModeProvider} from '@site/src/context/KbUiModeContext';
import KbFloatingTools from '@site/src/components/KbFloatingTools';

export default function Layout(props) {
  return (
    <KbUiModeProvider>
      <OriginalLayout {...props} />
      <KbFloatingTools />
    </KbUiModeProvider>
  );
}

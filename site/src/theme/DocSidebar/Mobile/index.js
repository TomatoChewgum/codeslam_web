import React, {useEffect, useRef} from 'react';
import clsx from 'clsx';
import {NavbarSecondaryMenuFiller, ThemeClassNames} from '@docusaurus/theme-common';
import {useNavbarMobileSidebar} from '@docusaurus/theme-common/internal';
import DocSidebarItems from '@theme/DocSidebarItems';
import DocsSidebarToolbar from '@site/src/components/DocsSidebarToolbar';
import {useKbUiMode} from '@site/src/context/KbUiModeContext';
import {
  dispatchRefreshBooksSidebar,
  useBooksSidebarLiveState,
} from '@site/src/lib/useBooksSidebarTreeSync';

const DocSidebarMobileSecondaryMenu = ({sidebar, path}) => {
  const mobileSidebar = useNavbarMobileSidebar();
  const {isEdit} = useKbUiMode();
  const [items] = useBooksSidebarLiveState(sidebar);
  const wasEditRef = useRef(false);
  useEffect(() => {
    if (isEdit && !wasEditRef.current) {
      dispatchRefreshBooksSidebar();
    }
    wasEditRef.current = isEdit;
  }, [isEdit]);
  return (
    <>
      <DocsSidebarToolbar />
      <ul className={clsx(ThemeClassNames.docs.docSidebarMenu, 'menu__list')}>
        <DocSidebarItems
          items={items}
          activePath={path}
          onItemClick={(item) => {
            if (item.type === 'category' && item.href) {
              mobileSidebar.toggle();
            }
            if (item.type === 'link') {
              mobileSidebar.toggle();
            }
          }}
          level={1}
        />
      </ul>
    </>
  );
};

function DocSidebarMobile(props) {
  return (
    <NavbarSecondaryMenuFiller component={DocSidebarMobileSecondaryMenu} props={props} />
  );
}

export default React.memo(DocSidebarMobile);

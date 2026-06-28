import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import clsx from 'clsx';
import {ThemeClassNames} from '@docusaurus/theme-common';
import {useAnnouncementBar, useScrollPosition} from '@docusaurus/theme-common/internal';
import {translate} from '@docusaurus/Translate';
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
} from '@dnd-kit/core';
import {SortableContext, arrayMove, verticalListSortingStrategy} from '@dnd-kit/sortable';
import DocSidebarItems from '@theme/DocSidebarItems';
import DocsSidebarToolbar from '@site/src/components/DocsSidebarToolbar';
import {reorder as reorderApi} from '@site/src/lib/kbApiClient';
import {findFirstDocId, parseBookSlugFromDocId} from '@site/src/lib/sidebarMeta';
import {SidebarDragProvider} from '@site/src/context/SidebarDragContext';
import {bookDndId} from '@site/src/lib/sidebarDndIds';
import {useKbUiMode} from '@site/src/context/KbUiModeContext';
import {
  dispatchRefreshBooksSidebar,
  useBooksSidebarLiveState,
} from '@site/src/lib/useBooksSidebarTreeSync';

import styles from './styles.module.css';

function bookRowSlug(it) {
  if (it?.customProps?.codeslamBookSlug) return String(it.customProps.codeslamBookSlug);
  return parseBookSlugFromDocId(findFirstDocId(it.items));
}

function useShowAnnouncementBar() {
  const {isActive} = useAnnouncementBar();
  const [showAnnouncementBar, setShowAnnouncementBar] = useState(isActive);

  useScrollPosition(
    ({scrollY}) => {
      if (isActive) {
        setShowAnnouncementBar(scrollY === 0);
      }
    },
    [isActive],
  );
  return isActive && showAnnouncementBar;
}

export default function DocSidebarDesktopContent({path, sidebar, className}) {
  const {isEdit} = useKbUiMode();
  const showAnnouncementBar = useShowAnnouncementBar();
  const [renderSidebar, setRenderSidebar] = useBooksSidebarLiveState(sidebar);
  const wasEditRef = useRef(false);
  useEffect(() => {
    if (isEdit && !wasEditRef.current) {
      dispatchRefreshBooksSidebar();
    }
    wasEditRef.current = isEdit;
  }, [isEdit]);

  const sensors = useSensors(
    useSensor(PointerSensor, {activationConstraint: {distance: 6}}),
    useSensor(KeyboardSensor),
  );

  const bookIds = useMemo(
    () =>
      renderSidebar
        .map((it) => {
          const slug = bookRowSlug(it);
          return slug ? bookDndId(slug) : null;
        })
        .filter(Boolean),
    [renderSidebar],
  );

  const handleBookDragEnd = useCallback(
    async (event) => {
      const {active, over} = event;
      if (!over || active.id === over.id) return;
      const oldIndex = bookIds.indexOf(String(active.id));
      const newIndex = bookIds.indexOf(String(over.id));
      if (oldIndex < 0 || newIndex < 0) return;
      const next = arrayMove(renderSidebar, oldIndex, newIndex);
      setRenderSidebar(next);
      const slugs = next.map((it) => bookRowSlug(it)).filter(Boolean);
      if (slugs.length > 0) {
        try {
          await reorderApi({type: 'books', ids: slugs});
        } catch {
          /* ignore */
        }
      }
    },
    [bookIds, renderSidebar],
  );

  const dragValue = useMemo(
    () => ({
      moveBook: async (slug, dir) => {
        const ids = renderSidebar.map((it) => bookRowSlug(it)).filter(Boolean);
        const from = ids.indexOf(slug);
        const to = from + dir;
        if (from < 0 || to < 0 || to >= ids.length) return;
        const next = arrayMove(renderSidebar, from, to);
        setRenderSidebar(next);
        const ordered = next.map((it) => bookRowSlug(it)).filter(Boolean);
        try {
          await reorderApi({type: 'books', ids: ordered});
        } catch {
          /* ignore */
        }
      },
    }),
    [renderSidebar],
  );

  return (
    <nav
      aria-label={translate({
        id: 'theme.docs.sidebar.navAriaLabel',
        message: 'Docs sidebar',
        description: 'The ARIA label for the sidebar navigation',
      })}
      className={clsx(
        'menu thin-scrollbar',
        styles.menu,
        showAnnouncementBar && styles.menuWithAnnouncementBar,
        className,
      )}>
      <DocsSidebarToolbar />
      <ul className={clsx(ThemeClassNames.docs.docSidebarMenu, 'menu__list')}>
        {isEdit ? (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleBookDragEnd}>
            <SortableContext items={bookIds} strategy={verticalListSortingStrategy}>
              <SidebarDragProvider value={dragValue}>
                <DocSidebarItems items={renderSidebar} activePath={path} level={1} />
              </SidebarDragProvider>
            </SortableContext>
          </DndContext>
        ) : (
          <DocSidebarItems items={renderSidebar} activePath={path} level={1} />
        )}
      </ul>
    </nav>
  );
}

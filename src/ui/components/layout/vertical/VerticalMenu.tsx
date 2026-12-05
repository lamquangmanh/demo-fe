import { useTheme } from '@mui/material/styles';
import PerfectScrollbar from 'react-perfect-scrollbar';
import type { VerticalMenuContextProps } from '@ui/menu/components/vertical-menu/Menu';
import { Menu, SubMenu, MenuItem } from '@ui/menu/vertical-menu';
import useVerticalNav from '@ui/menu/hooks/useVerticalNav';
import StyledVerticalNavExpandIcon from '@ui/menu/styles/vertical/StyledVerticalNavExpandIcon';
import menuItemStyles from '@ui/core/styles/vertical/menuItemStyles';
import menuSectionStyles from '@ui/core/styles/vertical/menuSectionStyles';
import { useMenuStore } from '@/domain/stores';

type RenderExpandIconProps = {
  open?: boolean;
  transitionDuration?: VerticalMenuContextProps['transitionDuration'];
};

const RenderExpandIcon = ({ open, transitionDuration }: RenderExpandIconProps) => (
  <StyledVerticalNavExpandIcon open={open} transitionDuration={transitionDuration}>
    <i className="ri-arrow-right-s-line" />
  </StyledVerticalNavExpandIcon>
);

const VerticalMenu = ({ scrollMenu }: {
  scrollMenu: (container: any, isPerfectScrollbar: boolean) => void;
}) => {
  const theme = useTheme();
  const { isBreakpointReached, transitionDuration } = useVerticalNav();
  const menus = useMenuStore((state) => state.flatMenus);
  const ScrollWrapper = isBreakpointReached ? 'div' : PerfectScrollbar;

  const renderChildren = (parentId: string): React.ReactNode =>
    menus.filter((item) => item.parentId === parentId).map((item) =>
      item.url ? (
        <MenuItem key={item.id} href={item.url} icon={<i className={item.icon || 'ri-menu-line'} />}>
          {item.name}
        </MenuItem>
      ) : (
        <SubMenu key={item.id} label={item.name} icon={<i className={item.icon || 'ri-apps-line'} />}>
          {renderChildren(item.id)}
        </SubMenu>
      ),
    );

  return (
    <ScrollWrapper
      {...(isBreakpointReached
        ? { className: 'bs-full overflow-y-auto overflow-x-hidden', onScroll: (container: any) => scrollMenu(container, false) }
        : { options: { wheelPropagation: false, suppressScrollX: true }, onScrollY: (container: any) => scrollMenu(container, true) })}
    >
      <Menu
        menuItemStyles={menuItemStyles(theme)}
        renderExpandIcon={({ open }) => <RenderExpandIcon open={open} transitionDuration={transitionDuration} />}
        renderExpandedMenuItemIcon={{ icon: <i className="ri-circle-line" /> }}
        menuSectionStyles={menuSectionStyles(theme)}
      >
        {renderChildren('')}
      </Menu>
    </ScrollWrapper>
  );
};

export default VerticalMenu;

import type { ChildrenType } from '@ui/core/types';
import LayoutWrapper from '@ui/layouts/LayoutWrapper';
import VerticalLayout from '@ui/layouts/VerticalLayout';
import Providers from '@ui/components/Providers';
import Navigation from '@ui/components/layout/vertical/Navigation';
import Navbar from '@ui/components/layout/vertical/Navbar';
import VerticalFooter from '@ui/components/layout/vertical/Footer';

export default function AdminLayout({ children }: ChildrenType) {
  return (
    <Providers direction="ltr">
      <LayoutWrapper
        verticalLayout={
          <VerticalLayout
            navigation={<Navigation />}
            navbar={<Navbar />}
            footer={<VerticalFooter />}
          >
            {children}
          </VerticalLayout>
        }
      />
    </Providers>
  );
}

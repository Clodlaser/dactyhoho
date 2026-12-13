import React, { useEffect, useState } from 'react';
import { ChildPage } from './pages/ChildPage';
import { ParentPage } from './pages/ParentPage';

function getRouteFromPath(): 'child' | 'parent' {
  return window.location.pathname.startsWith('/parent') ? 'parent' : 'child';
}

export const App: React.FC = () => {
  const [route, setRoute] = useState<'child' | 'parent'>(() => getRouteFromPath());

  useEffect(() => {
    const onPopState = () => setRoute(getRouteFromPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (target: 'child' | 'parent') => {
    const path = target === 'parent' ? '/parent' : '/';
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(target);
  };

  if (route === 'parent') {
    return <ParentPage onNavigateChild={() => navigate('child')} />;
  }

  return <ChildPage onNavigateParent={() => navigate('parent')} />;
};

export default App;

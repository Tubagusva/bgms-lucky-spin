import { useCallback, useEffect, useState } from 'react';
import { appConfig } from '@/config/app';

export type Route = 'spin' | 'admin';

function currentRoute(): Route {
  if (typeof window === 'undefined') return 'spin';
  const path = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash.replace(/^#\/?/, '');
  const adminPath = appConfig.admin.path.replace(/\/+$/, '');
  return path === adminPath || hash === 'admin' ? 'admin' : 'spin';
}

/**
 * Tiny router — no dependency needed for two screens.
 * Supports both /admin (needs an SPA rewrite on the host, provided in
 * vercel.json / netlify.toml) and #/admin (works anywhere, even from a
 * plain file:// build).
 */
export function useRoute(): [Route, (route: Route) => void] {
  const [route, setRoute] = useState<Route>(currentRoute);

  useEffect(() => {
    const sync = () => setRoute(currentRoute());
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  const navigate = useCallback((next: Route) => {
    const url = next === 'admin' ? appConfig.admin.path : '/';
    window.history.pushState({}, '', url);
    setRoute(next);
  }, []);

  return [route, navigate];
}

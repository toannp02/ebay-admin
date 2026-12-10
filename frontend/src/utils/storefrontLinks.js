export const ACCOUNT_LINKS = [
  { label: 'Profile', path: '/profile' },
  { label: 'Orders', path: '/order-history' },
  { label: 'Addresses', path: '/address' },
  { label: 'My reviews', path: '/my-reviews' },
  { label: 'Return requests', path: '/return-requests' },
];

export function accountLink(path, isAuthenticated) {
  return isAuthenticated ? { to: path } : { to: '/signin', state: { returnTo: path } };
}

export function accountPathAfterSignIn(returnTo) {
  return ACCOUNT_LINKS.some(({ path }) => returnTo === path) ? returnTo : '/';
}

export function catalogLocation(params = new URLSearchParams()) {
  return { pathname: '/', search: params.toString(), hash: '#market-catalog' };
}

// Product photos in /products/ come in two sizes: name.jpg (1400px) and
// name-sm.jpg (640px). srcSet lets the browser pick the smaller one for
// grids, thumbnails and phones. Uploaded photos (/media/...) have one size.
export const srcSet = (url) =>
  typeof url === 'string' && /^\/products\/[^/]+\.jpg$/.test(url) && !url.endsWith('-sm.jpg')
    ? `${url.replace(/\.jpg$/, '-sm.jpg')} 640w, ${url} 1400w`
    : undefined;

export const SIZES = {
  full: '100vw',
  half: '(min-width: 1024px) 50vw, 100vw',
  card: '(min-width: 1024px) 25vw, 50vw',
  thumb: '96px',
};

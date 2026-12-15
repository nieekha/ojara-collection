import { Link } from 'react-router-dom';

export default function NotFoundPage({ what = 'page' }) {
  return (
    <main className="max-w-[1512px] mx-auto px-4 sm:px-6 lg:px-[102px] pb-24 text-center" style={{ paddingTop: 'calc(var(--header-height) + 4rem)' }}>
      <p className="text-xs uppercase tracking-widest text-gray-500 mb-3">404</p>
      <h1 className="text-2xl sm:text-3xl font-semibold mb-4">We couldn’t find that {what}</h1>
      <p className="text-gray-600 mb-8">It may have sold out or moved. Everything we have is in the shop.</p>
      <Link to="/shop" className="inline-block bg-black text-white text-xs uppercase tracking-widest px-8 py-4 hover:bg-gray-800">Browse the shop</Link>
    </main>
  );
}

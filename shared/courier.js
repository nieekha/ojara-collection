// The delivery company orders ship with. Used by the storefront API and the admin panel.
export const COURIER = 'Upaya';

// Upaya codes look like KTMKTM12345-1234567.
export const TRACKING_CODE = /^[A-Z0-9][A-Z0-9-]{4,39}$/;

// Upaya's public tracking page, opened with the code already filled in.
export const trackingUrl = (code) => `https://upaya.com.np/track/?tracking=${encodeURIComponent(code)}`;

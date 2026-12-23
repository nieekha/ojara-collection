// Courier tracking code on each order, shown on "Track Your Order".
export default `
ALTER TABLE orders ADD COLUMN tracking_code TEXT NOT NULL DEFAULT '';
`;

import api from "./api";

export type MarketLoad = {
  id: number;
  load_number?: string;
  pickup_city: string;
  dropoff_city: string;
  pickup_date?: string | null;
  dropoff_date?: string | null;
  milage?: number | null;
  base_price_pkr?: number | null;
  instant_price_pkr?: number | null;
  market_status?: string;
  status?: string;
  has_bid?: boolean;
  my_bid_amount_pkr?: number | null;
  my_bid_status?: string | null;
};

const normalizeLoad = (raw: any): MarketLoad => ({
  id: raw.id,
  load_number: raw.load_number,
  pickup_city: raw.pickup_city,
  dropoff_city: raw.dropoff_city,
  pickup_date: raw.pickup_date,
  dropoff_date: raw.dropoff_date,
  milage: raw.milage,
  base_price_pkr: raw.base_price_pkr,
  instant_price_pkr: raw.instant_price_pkr,
  market_status: raw.market_status,
  status: raw.status,
  has_bid: Boolean(raw.has_bid ?? raw.my_bid ?? raw.driver_has_bid),
  my_bid_amount_pkr:
    raw.my_bid_amount_pkr ??
    raw.bid_amount_pkr ??
    raw.my_bid?.amount_pkr ??
    null,
  my_bid_status: raw.my_bid_status ?? raw.my_bid?.status ?? null,
});

const getDataArray = (payload: any): any[] => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.loads)) return payload.loads;
  if (Array.isArray(payload?.bids)) return payload.bids;
  return [];
};

export const fetchMarketLoads = async (): Promise<MarketLoad[]> => {
  const response = await api.get("marketplace/loads/");
  return getDataArray(response.data).map(normalizeLoad);
};

export const fetchMyMarketLoads = async (): Promise<MarketLoad[]> => {
  const response = await api.get("marketplace/my-loads/");
  return getDataArray(response.data).map(normalizeLoad);
};

export const createMyMarketLoad = async (payload: Record<string, any>) => {
  const response = await api.post("marketplace/my-loads/", payload);
  return response.data;
};

export const fetchLoadBids = async (loadId: number) => {
  const response = await api.get(`marketplace/loads/${loadId}/bids/`);
  return getDataArray(response.data);
};

export const submitBid = async (
  loadId: number,
  amountPkr: number,
  message?: string
) => {
  const payload: { amount_pkr: number; message?: string } = {
    amount_pkr: amountPkr,
  };
  if (message && message.trim()) {
    payload.message = message.trim();
  }

  const response = await api.post(`marketplace/loads/${loadId}/bids/`, payload);
  return response.data;
};

export const acceptBid = async (bidId: number) => {
  const response = await api.post(`marketplace/bids/${bidId}/accept/`);
  return response.data;
};

export const instantBookLoad = async (loadId: number) => {
  const response = await api.post(`marketplace/loads/${loadId}/instant-book/`);
  return response.data;
};

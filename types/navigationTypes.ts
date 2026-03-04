export type MarketLoadNavigationType = {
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

export type StackParamList = {
  Login: undefined;
  HomeScreen: undefined;
  LocationTracker: undefined;
  LoadDetail: { loadId: number };
  ShipmentList: undefined;
  MarketLoadBid: { load: MarketLoadNavigationType };
};


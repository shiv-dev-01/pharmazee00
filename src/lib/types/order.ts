export interface OrderProduct {
  product_id: string;
  sku: string;
  price: string;
  product_qty: string;
  name: string;
  billing_model: {
    id: string;
    name: string;
    description: string;
  };
  // Subscription-related properties
  recurring_date?: string;
  next_subscription_product?: string;
  next_subscription_product_price?: string;
  next_subscription_product_id?: string;
}

export interface OrderCustomer {
  order_id: string;
  first_name: string;
  last_name: string;
  email_address: string;
  order_date?: string;
  order_total?: string;
  agent_commission?: string;
  agent_commission_type?: string;
  agent_commission_amount?: string;
}

export interface Order {
  // API response structure (from get_user_orders)
  order_id?: string;
  time?: string;
  order_status?: string;
  on_hold?: string;
  tracking_number?: string;
  product_img?: string;
  product_name?: string;
  product_price?: string;
  product_sku?: string;
  product_category_name?: string;
  product_description?: string;

  // Original structure
  customer_info?: OrderCustomer;
  products?: OrderProduct[];
}

// Specific type for get_user_orders API response
export interface UserOrdersResponse {
  status: number;
  message: string;
  data: Order[];
  pagination: OrderListPagination;
}

export interface OrderListPagination {
  current_page: number;
  total_pages: number;
  total_records: number;
  per_page: number;
  has_next_page: boolean;
  has_previous_page: boolean;
}

export interface OrderListResponse {
  status: number;
  message: string;
  data: Order[];
  pagination: OrderListPagination;
}

export interface OrderSuccess {
  order_id: string;
  status: number;
}

export interface OrderError {
  status: string;
  message: string;
}

export interface OrderResponse {
  status: number;
  message: string;
  orders?: OrderSuccess[];
  errors?: OrderError[];
}

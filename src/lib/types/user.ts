export interface User {
  customer_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
}

export interface UserOrderProduct {
  product_id: string;
  product_name: string;
  sku: string;
  recurring_date: string;
  next_subscription_product_id: string;
  next_subscription_product_price: string;
  next_subscription_product: string;
}

export interface UserOrder {
  order_id: string;
  time: string;
  order_status: string;
  on_hold: string;
  tracking_number: string;
  product_img: string;
  product_name: string;
  product_price: string;
  product_sku: string;
  product_category_name: string;
  product_description: string;
  products: UserOrderProduct[];
}

export interface UserOrdersPagination {
  current_page: number;
  total_pages: number;
  total_records: number;
  per_page: number;
  has_next_page: boolean;
  has_previous_page: boolean;
}

export interface UserOrdersResponse {
  status: number;
  message: string;
  data: UserOrder[];
  pagination: UserOrdersPagination;
}

export interface UsersResponse {
  status: number;
  message: string;
  total_customers: number;
  data: User[];
}

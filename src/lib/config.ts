// Base API configuration
// export const API_BASE_URL = "https://panel.whitelabelmd.com/pharmazee/api";
export const API_BASE_URL = "https://panel.whitelabelmd.com/pharmazee/api";

export const API_ENDPOINTS = {
  PRODUCTS: "/get_products_test",
  GATEWAYS: "/get_gateway",
  SHIPPING: "/shipping_method_find",
  BILLING_MODELS: "/billing_model_view",
  COUPONS: "/check_coupons_new",
  CREATE_ORDER: "/add_user_check_product_agent_test",
  SUBSCRIPTION_ORDER_UPDATE: "/subscription_order_update",
  STRIPE_CREATE_PAYMENT_INTENT: "/stripe/create-payment-intent",
} as const;

export const STRIPE_PUBLISHABLE_KEY =
  import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY ||
  "pk_test_51T7e4bDv37rWLjB7AAG11a2KtPEldzrFwtfbyZsawzhq5S63pd5lxxmsfWzG7Nn4yxYNyx3xRX1c1bTfxEEOySSw00eKe1dQGL";

import type {
  Customer,
  Payment,
  Product,
  ShippingMethod,
  Gateway,
  BillingModel,
  CouponInfo,
  OrderSuccess,
  OrderError,
} from "../../lib/types";

export interface OrderResponseState {
  message: string;
  orders: OrderSuccess[];
  errors: OrderError[];
}

export interface OrderState {
  customer: Customer | null;
  products: Product[];
  selectedShippingMethod: ShippingMethod | null; // Keep for backward compatibility
  selectedShippingMethods: Record<string, ShippingMethod>; // New: one per campaign_id
  payment: Payment;
  productGateways: Record<number, Gateway>;
  productBillingModels: Record<number, BillingModel>;
  productCoupons: Record<number, CouponInfo>;
  useSameAddress: boolean;
  isCallCenter: boolean;
  isSubmitting: boolean;
  orderResponse: OrderResponseState | null;
  stripeClientSecret: string | null;
  isLoadingStripeIntent: boolean;
  stripeIntentError: string | null;
}

export interface OrderActions {
  setCustomer: (customer: Customer | null) => void;
  addProduct: (product: Product) => void;
  removeProduct: (productId: string) => void;
  updateProductCustomPrice: (
    productId: string,
    customPrice: number | undefined
  ) => void;
  updateProductQuantity: (productId: string, quantity: number) => void;
  setShippingMethod: (method: ShippingMethod) => void; // Keep for backward compatibility
  setShippingMethodForCampaign: (
    campaignId: string | number,
    method: ShippingMethod
  ) => void;
  setPayment: (payment: Partial<Payment>) => void;
  setProductGateway: (productId: number, gateway: Gateway) => void;
  setProductBillingModel: (productId: number, model: BillingModel) => void;
  setProductCoupon: (productId: number, couponInfo: CouponInfo) => void;
  clearProductCoupon: (productId: number) => void;
  setUseSameAddress: (same: boolean) => void;
  setIsCallCenter: (isCallCenter: boolean) => void;
  setOrderResponse: (response: OrderResponseState | null) => void;
  createOrder: (
    nextBillingDate?: string,
    refType?: string,
    refId?: string,
    stripePaymentIntentId?: string
  ) => Promise<void>;
  initializeStripeIntent: () => Promise<void>;
  clearStripeSession: () => void;
  reset: () => void;
}

import type { OrderState } from "./types";

export const initialState: OrderState = {
  customer: null,
  products: [],
  selectedShippingMethod: null,
  selectedShippingMethods: {},
  payment: {
    paymentType: "card",
    cardType: "",
    cardholderName: "",
    cardNumber: "",
    expiryDate: "",
    cvv: "",
  },
  productGateways: {},
  productBillingModels: {},
  productCoupons: {},
  useSameAddress: true,
  isCallCenter: false,
  isSubmitting: false,
  orderResponse: null,
  stripeClientSecret: null,
  isLoadingStripeIntent: false,
  stripeIntentError: null,
};

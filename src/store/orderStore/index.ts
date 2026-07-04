import { create } from "zustand";
import { persist } from "zustand/middleware";
import { orderService } from "../../lib/api/services/orders";
import { useProductLineStore } from "../productLineStore";
import { createOrderFormData } from "../../lib/utils/formData";
import { validateOrder } from "../../lib/validations/orderValidation";
import { initialState } from "./initialState";
import type { OrderState, OrderActions } from "./types";
import type { ShippingMethod } from "../../lib/types";
import toast from "react-hot-toast";
import {
  buildPaymentIntentPayload,
  stripeService,
} from "../../lib/api/services/stripe";
import { calculateTotal } from "../../lib/utils/calculations";

export const useOrderStore = create<OrderState & OrderActions>()(
  persist(
    (set, get) => ({
      ...initialState,

      setCustomer: (customer) => set({ customer }),

      addProduct: (product) =>
        set((state) => {
          const existingProductIndex = state.products.findIndex(
            (p) => p.product_id === product.product_id
          );

          if (existingProductIndex !== -1) {
            // Product exists, increment quantity
            const updatedProducts = [...state.products];
            updatedProducts[existingProductIndex] = {
              ...updatedProducts[existingProductIndex],
              quantity:
                (updatedProducts[existingProductIndex].quantity || 1) + 1,
            };
            return { products: updatedProducts };
          } else {
            // New product, add it
            return {
              products: [
                ...state.products,
                { ...product, quantity: product.quantity || 1 },
              ],
            };
          }
        }),

      removeProduct: (productId) =>
        set((state) => {
          const updatedProducts = state.products.filter(
            (p) => p.product_id.toString() !== productId
          );
          
          // Get remaining campaign IDs
          const remainingCampaignIds = new Set(
            updatedProducts.map((p) => String(p.campaign_id || "default"))
          );
          
          // Clear shipping methods for campaigns that no longer have products
          const updatedShippingMethods: Record<string, ShippingMethod> = {};
          if (state.selectedShippingMethods) {
            Object.entries(state.selectedShippingMethods).forEach(([campaignId, method]) => {
              if (remainingCampaignIds.has(campaignId)) {
                updatedShippingMethods[campaignId] = method;
              }
            });
          }
          
          return {
            products: updatedProducts,
            productGateways: Object.fromEntries(
              Object.entries(state.productGateways).filter(
                ([id]) => id.toString() !== productId
              )
            ),
            productBillingModels: Object.fromEntries(
              Object.entries(state.productBillingModels).filter(
                ([id]) => id.toString() !== productId
              )
            ),
            productCoupons: Object.fromEntries(
              Object.entries(state.productCoupons).filter(
                ([id]) => id.toString() !== productId
              )
            ),
            selectedShippingMethods: updatedShippingMethods,
          };
        }),

      updateProductCustomPrice: (productId, customPrice) =>
        set((state) => ({
          products: state.products.map((product) =>
            product.product_id.toString() === productId
              ? { ...product, custom_price: customPrice }
              : product
          ),
        })),

      updateProductQuantity: (productId, quantity) =>
        set((state) => ({
          products: state.products.map((product) => {
            if (product.product_id.toString() !== productId) return product;
            const safeQuantity = Math.max(1, Number.isFinite(quantity) ? quantity : 1);
            return { ...product, quantity: safeQuantity };
          }),
        })),

      setShippingMethod: (method) => set({ selectedShippingMethod: method }),

      setShippingMethodForCampaign: (campaignId, method) =>
        set((state) => ({
          selectedShippingMethods: {
            ...state.selectedShippingMethods,
            [String(campaignId)]: method,
          },
        })),

      setPayment: (payment) =>
        set((state) => ({
          payment: { ...state.payment, ...payment },
        })),

      setProductGateway: (productId, gateway) =>
        set((state) => ({
          productGateways: { ...state.productGateways, [productId]: gateway },
        })),

      setProductBillingModel: (productId, model) =>
        set((state) => ({
          productBillingModels: {
            ...state.productBillingModels,
            [productId]: model,
          },
        })),

      setProductCoupon: (productId, couponInfo) =>
        set((state) => ({
          productCoupons: { ...state.productCoupons, [productId]: couponInfo },
        })),

      clearProductCoupon: (productId) =>
        set((state) => {
          const { [productId]: _, ...rest } = state.productCoupons;
          return { productCoupons: rest };
        }),

      setUseSameAddress: (same) => set({ useSameAddress: same }),

      setOrderResponse: (response) => set({ orderResponse: response }),

      setIsCallCenter: (isCallCenter) => set({ isCallCenter }),

      clearStripeSession: () =>
        set({
          stripeClientSecret: null,
          isLoadingStripeIntent: false,
          stripeIntentError: null,
        }),

      initializeStripeIntent: async () => {
        const state = get();
        if (state.payment.paymentType !== "offline") return;

        if (!state.customer?.email?.trim()) {
          set({
            stripeClientSecret: null,
            isLoadingStripeIntent: false,
            stripeIntentError:
              "Customer email is required before Stripe payment can load",
          });
          return;
        }

        if (!state.products.length) {
          set({
            stripeClientSecret: null,
            isLoadingStripeIntent: false,
            stripeIntentError: "Add at least one product to enable Stripe payment",
          });
          return;
        }

        const totalDollars = calculateTotal(
          state.products,
          state.productCoupons,
          state.selectedShippingMethod,
          state.selectedShippingMethods
        );

        if (totalDollars <= 0) {
          set({
            stripeClientSecret: null,
            isLoadingStripeIntent: false,
            stripeIntentError: "Order total must be greater than zero",
          });
          return;
        }

        set({ isLoadingStripeIntent: true, stripeIntentError: null });

        try {
          const payload = buildPaymentIntentPayload(
            state.customer.email.trim(),
            state.products,
            state.productCoupons,
            state.selectedShippingMethod,
            state.selectedShippingMethods
          );

          const { clientSecret } =
            await stripeService.createPaymentIntent(payload);

          set({
            stripeClientSecret: clientSecret,
            isLoadingStripeIntent: false,
            stripeIntentError: null,
          });
        } catch (error) {
          const message =
            error instanceof Error
              ? error.message
              : "Failed to initialize Stripe payment";
          set({
            stripeClientSecret: null,
            isLoadingStripeIntent: false,
            stripeIntentError: message,
          });
        }
      },

      createOrder: async (
        nextBillingDate?: string,
        refType?: string,
        refId?: string,
        stripePaymentIntentId?: string
      ) => {
        const state = get();
        const validationError = validateOrder(state);

        if (validationError) {
          toast.error(validationError);
          return;
        }

        set({ isSubmitting: true });

        try {
          const productLine = useProductLineStore.getState().selectedLine;
          const payment = stripePaymentIntentId
            ? { ...state.payment, stripePaymentIntentId }
            : state.payment;

          const formData = createOrderFormData({
            customer: state.customer,
            payment,
            products: state.products,
            productGateways: state.productGateways,
            productBillingModels: state.productBillingModels,
            productCoupons: state.productCoupons,
            selectedShippingMethod: state.selectedShippingMethod,
            selectedShippingMethods: state.selectedShippingMethods,
            useSameAddress: state.useSameAddress,
            isCallCenter: state.isCallCenter,
            nextBillingDate,
            refType,
            refId,
          });

          const response = await orderService.createOrder(
            productLine,
            formData
          );

          set({
            orderResponse: {
              message: response.message,
              orders: response.orders || [],
              errors: response.errors || [],
            },
          });

          if (
            response.status === 1 &&
            (!response.errors || response.errors.length === 0)
          ) {
            setTimeout(() => get().reset(), 2000);
          }
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Failed to process order";
          set({
            orderResponse: {
              message: errorMessage,
              orders: [],
              errors: [{ status: "error", message: errorMessage }],
            },
          });
          toast.error(errorMessage);
        } finally {
          set({ isSubmitting: false });
        }
      },

      reset: () => set(initialState),
    }),
    {
      name: "order-store",
      version: 1,
      partialize: (state) => ({
        isCallCenter: state.isCallCenter,
        useSameAddress: state.useSameAddress,
      }),
    }
  )
);

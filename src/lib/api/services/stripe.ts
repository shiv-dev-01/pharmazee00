import axios from "axios";
import { API_BASE_URL, API_ENDPOINTS } from "../../config";
import type { Product } from "../../types/product";
import { calculateTotal } from "../../utils/calculations";
import type { ShippingMethod } from "../../types";

export interface CreatePaymentIntentRequest {
  email: string;
  productName: string;
  sku: string;
  amount: number;
  currency: string;
  productId: string;
}

interface CouponInfo {
  isValid: boolean;
  discount: number;
}

function extractClientSecret(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const record = data as Record<string, unknown>;

  if (typeof record.clientSecret === "string") return record.clientSecret;
  if (typeof record.client_secret === "string") return record.client_secret;

  const nested = record.data;
  if (nested && typeof nested === "object") {
    const inner = nested as Record<string, unknown>;
    if (typeof inner.clientSecret === "string") return inner.clientSecret;
    if (typeof inner.client_secret === "string") return inner.client_secret;
  }

  return null;
}

export function buildPaymentIntentPayload(
  email: string,
  products: Product[],
  productCoupons: Record<number, CouponInfo>,
  selectedShippingMethod: ShippingMethod | null,
  selectedShippingMethods?: Record<string, ShippingMethod>
): CreatePaymentIntentRequest {
  const primary = products[0];
  const totalDollars = calculateTotal(
    products,
    productCoupons,
    selectedShippingMethod,
    selectedShippingMethods
  );

  return {
    email,
    productName: products.map((p) => p.product_name).join(", "),
    sku: primary?.product_sku || "ORDER",
    amount: Math.max(50, Math.round(totalDollars * 100)),
    currency: "usd",
    productId: String(primary?.uniq_id || primary?.product_id || ""),
  };
}

export const stripeService = {
  createPaymentIntent: async (
    payload: CreatePaymentIntentRequest
  ): Promise<{ clientSecret: string; raw: unknown }> => {
    const response = await axios.post(
      `${API_BASE_URL}${API_ENDPOINTS.STRIPE_CREATE_PAYMENT_INTENT}`,
      payload
    );

    const clientSecret = extractClientSecret(response.data);
    if (!clientSecret) {
      const message =
        (response.data as { message?: string })?.message ||
        "Payment intent created but no client secret was returned";
      throw new Error(message);
    }

    return { clientSecret, raw: response.data };
  },
};

import type { Product } from "../api/services/products";
import type { ShippingMethod } from "../types";

interface CouponInfo {
  isValid: boolean;
  discount: number;
  discountType?: "percent" | "amount";
  discountValue?: number;
}

export function getProductPrice(product: Product): number {
  return product.custom_price ?? product.product_price;
}

export function calculateProductTotal(product: Product): number {
  const price = getProductPrice(product);
  return price * (product.quantity || 1);
}

export function calculateSubtotal(products: Product[]): number {
  return products.reduce(
    (total, product) => total + calculateProductTotal(product),
    0
  );
}

export function calculateCouponDiscount(
  productCoupons: Record<number, CouponInfo>,
  products: Product[]
): number {
  if (!productCoupons) return 0;

  // Group products by campaign and calculate discount per campaign
  // Since API returns combined discount_amount for all products in a campaign,
  // we should only count the discount once per campaign
  const campaignDiscounts = new Map<string, number>();

  Object.entries(productCoupons).forEach(([productId, coupon]) => {
    if (coupon?.isValid) {
      const product = products.find(
        (p) => p.product_id.toString() === productId
      );
      if (product) {
        const campaignId = String(product.campaign_id || "default");
        
        // Only count discount once per campaign (use the discount from first product in campaign)
        if (!campaignDiscounts.has(campaignId)) {
          // The discount stored in coupon is already the combined discount for the campaign
          // (as returned by the API), so we just use it directly
          campaignDiscounts.set(campaignId, coupon.discount || 0);
        }
      }
    }
  });

  // Sum up all campaign discounts
  return Array.from(campaignDiscounts.values()).reduce((total, discount) => total + discount, 0);
}

export function calculateTotalShippingCost(
  selectedShippingMethods: Record<string, ShippingMethod> | undefined,
  selectedShippingMethod: ShippingMethod | null,
  products?: Product[]
): number {
  let totalShipping = 0;

  // Count campaign 36 products (each creates a separate order)
  const campaign36ProductCount = products
    ? products.filter((p) => String(p.campaign_id) === "36").length
    : 0;

  // Add shipping costs from multiple campaigns
  if (selectedShippingMethods) {
    Object.entries(selectedShippingMethods).forEach(([campaignId, method]) => {
      if (method && method.initial_amount) {
        const shippingCost = parseFloat(method.initial_amount);

        // For campaign 36, multiply by number of products (one shipping per order)
        if (campaignId === "36" && campaign36ProductCount > 0) {
          totalShipping += shippingCost * campaign36ProductCount;
        } else {
          totalShipping += shippingCost;
        }
      }
    });
  }

  // Fallback to single shipping method if no multiple methods
  if (totalShipping === 0 && selectedShippingMethod) {
    const shippingCost = parseFloat(
      selectedShippingMethod.initial_amount || "0"
    );

    // Check if we have campaign 36 products and need to multiply
    if (products && campaign36ProductCount > 0) {
      // Check if the selected shipping method is for campaign 36
      const hasCampaign36Products = products.some(
        (p) => String(p.campaign_id) === "36"
      );
      if (hasCampaign36Products) {
        totalShipping = shippingCost * campaign36ProductCount;
      } else {
        totalShipping = shippingCost;
      }
    } else {
      totalShipping = shippingCost;
    }
  }

  return totalShipping;
}

export function calculateTotal(
  products: Product[],
  productCoupons: Record<number, CouponInfo>,
  shippingMethod: ShippingMethod | null,
  selectedShippingMethods?: Record<string, ShippingMethod>
): number {
  const subtotal = calculateSubtotal(products);
  const couponDiscount = calculateCouponDiscount(productCoupons, products);
  const shippingCost = calculateTotalShippingCost(
    selectedShippingMethods,
    shippingMethod,
    products
  );

  return subtotal - couponDiscount + shippingCost;
}

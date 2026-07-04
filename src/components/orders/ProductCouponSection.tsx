import React from "react";
import { Loader2, X } from "lucide-react";
import { useOrderStore } from "../../store/orderStore";
import { useProductLineStore } from "../../store/productLineStore";
import { couponService } from "../../lib/api/services/coupons";
import { formatCurrency } from "../../lib/utils";
import { calculateProductTotal } from "../../lib/utils/calculations";
import type { Product } from "../../lib/api/services/products";
import type { CouponInfo } from "../../lib/types";
import toast from "react-hot-toast";

interface ProductCouponSectionProps {
  product: Product;
}

export function ProductCouponSection({ product }: ProductCouponSectionProps) {
  const { selectedLine } = useProductLineStore();
  const {
    products = [],
    productCoupons,
    setProductCoupon,
    clearProductCoupon,
  } = useOrderStore();
  const [isValidating, setIsValidating] = React.useState(false);

  const couponInfo = productCoupons[product.product_id];

  /** Same cart order as `products`, filtered to this product's campaign (or solo if no campaign). */
  const campaignGroupProducts = React.useMemo(() => {
    const cid = product.campaign_id;
    const hasCampaign =
      cid !== undefined && cid !== null && String(cid).trim() !== "";
    if (!hasCampaign) return [product];
    const key = String(cid);
    return products.filter((p) => String(p.campaign_id) === key);
  }, [products, product]);

  const totalForCampaignGroup = React.useMemo(() => {
    return campaignGroupProducts.reduce((sum, p) => {
      return sum + calculateProductTotal(p);
    }, 0);
  }, [campaignGroupProducts]);

  const handleValidateCoupon = async (code: string) => {
    if (!code.trim()) return;

    setIsValidating(true);
    try {
      const productIdsToUse = campaignGroupProducts.map((p) => p.product_id);
      const qtyToUse = campaignGroupProducts.map((p) => p.quantity ?? 1);

      const response = await couponService.validateCoupon(
        selectedLine,
        code,
        totalForCampaignGroup,
        productIdsToUse,
        qtyToUse
      );

      if (response.status === 1) {
        // Calculate discount based on percentage or fixed amount
        let discount = 0;
        const discountPercent = parseFloat(response.discount_percent);
        const discountAmount = parseFloat(response.discount_amount);

        if (discountAmount > 0) {
          // Use fixed amount discount
          discount = discountAmount;
        } else if (discountPercent > 0) {
          // Calculate percentage discount
          discount = (totalForCampaignGroup * discountPercent) / 100;
        }

        const couponData: CouponInfo = {
          code,
          isValid: true,
          discount,
          discountType: discountAmount > 0 ? "amount" : "percent",
          discountValue: discountAmount > 0 ? discountAmount : discountPercent,
        };

        if (campaignGroupProducts.length > 1) {
          campaignGroupProducts.forEach((p) => {
            setProductCoupon(p.product_id, couponData);
          });
          toast.success(
            `Coupon applied successfully to all products in this campaign!`
          );
        } else {
          setProductCoupon(product.product_id, couponData);
          toast.success("Coupon applied successfully!");
        }
      } else {
        const errorData: CouponInfo = {
          code,
          isValid: false,
          discount: 0,
          error: response.message,
        };

        if (campaignGroupProducts.length > 1) {
          campaignGroupProducts.forEach((p) => {
            setProductCoupon(p.product_id, errorData);
          });
        } else {
          setProductCoupon(product.product_id, errorData);
        }
        toast.error(response.message || "Invalid coupon code");
      }
    } catch (error) {
      const errorData: CouponInfo = {
        code,
        isValid: false,
        discount: 0,
        error: "Failed to validate coupon",
      };

      if (campaignGroupProducts.length > 1) {
        campaignGroupProducts.forEach((p) => {
          setProductCoupon(p.product_id, errorData);
        });
      } else {
        setProductCoupon(product.product_id, errorData);
      }
      toast.error("Failed to validate coupon");
    } finally {
      setIsValidating(false);
    }
  };

  const handleCouponChange = (code: string) => {
    const couponData: CouponInfo = {
      code: code.toUpperCase(),
      isValid: false,
      discount: 0,
    };

    if (campaignGroupProducts.length > 1) {
      campaignGroupProducts.forEach((p) => {
        setProductCoupon(p.product_id, couponData);
      });
    } else {
      setProductCoupon(product.product_id, couponData);
    }
  };

  const handleClearCoupon = () => {
    if (campaignGroupProducts.length > 1) {
      campaignGroupProducts.forEach((p) => {
        clearProductCoupon(p.product_id);
      });
    } else {
      clearProductCoupon(product.product_id);
    }
  };

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium text-gray-900">
          Coupon for {product.product_name}
          {campaignGroupProducts.length > 1 && (
            <span className="ml-2 text-sm font-normal text-gray-500">
              (applies to all products in this campaign)
            </span>
          )}
        </h3>
        <span className="text-sm text-gray-500">
          SKU: {product.product_sku}
        </span>
      </div>

      <div className="space-y-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={couponInfo?.code || ""}
              onChange={(e) => handleCouponChange(e.target.value)}
              placeholder="Enter promo code"
              className="block w-full border border-gray-300 rounded-lg shadow-sm py-2 px-3 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 pr-8"
            />
            {couponInfo?.code && (
              <button
                onClick={handleClearCoupon}
                className="absolute right-2 top-2.5 text-gray-400 hover:text-gray-500"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            onClick={() => handleValidateCoupon(couponInfo?.code || "")}
            disabled={isValidating || !couponInfo?.code}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center min-w-[100px]"
          >
            {isValidating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Apply"
            )}
          </button>
        </div>

        {couponInfo?.isValid && (
          <div className="flex justify-between items-center text-sm">
            <span className="text-green-600">
              {couponInfo.discountType === "percent"
                ? `${couponInfo.discountValue}% off`
                : "Fixed amount discount"}
            </span>
            <span className="font-medium text-green-600">
              -{formatCurrency(couponInfo.discount)}
            </span>
          </div>
        )}

        {couponInfo?.error && (
          <p className="text-sm text-red-600">{couponInfo.error}</p>
        )}
      </div>
    </div>
  );
}

import { useOrderStore } from "../../store/orderStore";
import { formatCurrency } from "../../lib/utils";
import {
  calculateSubtotal,
  calculateCouponDiscount,
  calculateTotal,
  calculateTotalShippingCost,
  getProductPrice,
} from "../../lib/utils/calculations";

export function OrderSummary() {
  const {
    products = [],
    selectedShippingMethod,
    selectedShippingMethods,
    productCoupons = {},
  } = useOrderStore();

  const subtotal = calculateSubtotal(products || []);
  const couponDiscount = calculateCouponDiscount(
    productCoupons || {},
    products || []
  );
  const totalShippingCost = calculateTotalShippingCost(
    selectedShippingMethods,
    selectedShippingMethod,
    products
  );
  const total = calculateTotal(
    products || [],
    productCoupons || {},
    selectedShippingMethod,
    selectedShippingMethods
  );

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <h2 className="text-lg font-medium text-gray-900 mb-4">Order Summary</h2>

      <div className="space-y-4">
        {products &&
          (() => {
            // Group products by campaign
            const campaignGroups = new Map<string, typeof products>();
            products.forEach((product) => {
              const campaignId = String(product.campaign_id || "default");
              if (!campaignGroups.has(campaignId)) {
                campaignGroups.set(campaignId, []);
              }
              campaignGroups.get(campaignId)!.push(product);
            });

            // Render products grouped by campaign
            return Array.from(campaignGroups.entries()).map(
              ([campaignId, campaignProducts]) => {
                // Get discount from first product in campaign (all products in campaign share same discount)
                const firstProduct = campaignProducts[0];
                const couponInfo = productCoupons?.[firstProduct.product_id];
                const hasCampaignDiscount = couponInfo?.isValid;

                return (
                  <div key={campaignId} className="space-y-2">
                    {campaignProducts.map((product) => {
                      const productPrice = getProductPrice(product);
                      const productTotal = productPrice * (product.quantity || 1);
                      const hasCustomPrice = product.custom_price !== undefined;

                      return (
                        <div key={product.product_id} className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-500">
                              {product.product_name} x {product.quantity || 1}
                            </span>
                            <div className="text-right">
                              <span
                                className={`font-medium ${hasCustomPrice ? "text-blue-600" : ""
                                  }`}
                              >
                                {formatCurrency(productTotal)}
                              </span>
                              {hasCustomPrice && (
                                <div className="text-xs text-gray-400 line-through">
                                  {formatCurrency(
                                    product.product_price * (product.quantity || 1)
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                          {product.cost_of_goods_sold !== undefined && (
                            <div className="flex justify-between text-xs text-gray-500">
                              <span>Cost</span>
                              <span className="text-green-600 font-semibold">
                                {formatCurrency(
                                  product.cost_of_goods_sold * (product.quantity || 1)
                                )}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {/* Show discount once per campaign */}
                    {hasCampaignDiscount && (
                      <div className="flex justify-between text-sm text-green-600 pl-4 border-l-2 border-green-200">
                        <span>
                          Discount
                          {campaignProducts.length > 1 && (
                            <span className="text-xs text-gray-500 ml-1">
                              (Campaign {campaignId})
                            </span>
                          )}
                        </span>
                        <span>-{formatCurrency(couponInfo.discount)}</span>
                      </div>
                    )}
                  </div>
                );
              }
            );
          })()}
        {/* coustom price add star */}
        {/* coustom price add end */}

        <div className="border-t pt-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Subtotal</span>
            <span className="font-medium">{formatCurrency(subtotal)}</span>
          </div>

          {/* Display shipping costs */}
          {totalShippingCost > 0 && (
            <>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Shipping</span>
                <span className="font-medium">
                  {formatCurrency(totalShippingCost)}
                </span>
              </div>

              {/* Show breakdown for campaign 36 shipping (one per product/order) */}
              {selectedShippingMethods?.["36"] &&
                products &&
                (() => {
                  const campaign36Products = products.filter(
                    (p) => String(p.campaign_id) === "36"
                  );
                  const campaign36Count = campaign36Products.length;
                  const campaign36Shipping = parseFloat(
                    selectedShippingMethods["36"].initial_amount || "0"
                  );

                  if (campaign36Count > 1 && campaign36Shipping > 0) {
                    return (
                      <div className="pl-4 space-y-1 text-xs text-gray-400">
                        <div className="flex justify-between">
                          <span>Campaign 36 ({campaign36Count} orders)</span>
                          <span>
                            {formatCurrency(campaign36Shipping)} ×{" "}
                            {campaign36Count} ={" "}
                            {formatCurrency(
                              campaign36Shipping * campaign36Count
                            )}
                          </span>
                        </div>
                      </div>
                    );
                  }
                  return null;
                })()}

              {/* Show individual shipping costs if multiple campaigns */}
              {selectedShippingMethods &&
                Object.keys(selectedShippingMethods).length > 1 && (
                  <div className="pl-4 space-y-1 text-xs text-gray-400">
                    {Object.entries(selectedShippingMethods).map(
                      ([campaignId, method]) => {
                        // Skip campaign 36 if we already showed the breakdown above
                        if (campaignId === "36") {
                          const campaign36Products = products.filter(
                            (p) => String(p.campaign_id) === "36"
                          );
                          if (campaign36Products.length > 1) {
                            return null;
                          }
                        }
                        return (
                          <div
                            key={campaignId}
                            className="flex justify-between"
                          >
                            <span>Campaign {campaignId}</span>
                            <span>
                              {parseFloat(method.initial_amount) === 0
                                ? "FREE"
                                : formatCurrency(
                                  parseFloat(method.initial_amount)
                                )}
                            </span>
                          </div>
                        );
                      }
                    )}
                  </div>
                )}
            </>
          )}

          {couponDiscount > 0 && (
            <div className="flex justify-between text-sm text-green-600">
              <span>Total Discount</span>
              <span>-{formatCurrency(couponDiscount)}</span>
            </div>
          )}

          <div className="flex justify-between text-base font-medium border-t pt-2">
            <span>Total</span>
            <span>{formatCurrency(total)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

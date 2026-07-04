import { useState } from "react";
import { formatCurrency } from "../../lib/utils";
import type { Order } from "../../lib/types/order";
import { EditSubscriptionModal } from "./EditSubscriptionModal";
import {
  Edit,
  Calendar,
  Package,
  DollarSign,
  RefreshCw,
  ShoppingCart,
} from "lucide-react";
import { userService } from "../../lib/api/users";
import { useProductLineStore } from "../../store/productLineStore";
import { toast } from "react-hot-toast";

interface OrderCardProps {
  order: Order;
  onOrderUpdate?: () => void;
}

export function OrderCardByEmail({ order, onOrderUpdate }: OrderCardProps) {
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const selectedLine = useProductLineStore((state) => state.selectedLine);

  const handleEditSubscription = (product: any) => {
    setEditingProduct(product);
    setIsEditModalOpen(true);
  };

  const handleUpdateSubscription = async (data: {
    order_id: string;
    product_id: string;
    new_recurring_date: string;
    new_recurring_price: string;
  }) => {
    try {
      await userService.updateSubscriptionOrder(selectedLine, data);
      toast.success("Subscription updated successfully");

      // Call the callback to refresh the orders list
      if (onOrderUpdate) {
        onOrderUpdate();
      }
    } catch (error) {
      toast.error("Failed to update subscription");
      console.error("Error updating subscription:", error);
    }
  };

  // Handle both possible order structures
  const getOrderId = () => {
    // Check if order_id is directly on the order (API response structure)
    if (order.order_id) {
      return order.order_id;
    }
    // Check if order_id is nested under customer_info (original type structure)
    if (order.customer_info?.order_id) {
      return order.customer_info.order_id;
    }
    return "Unknown";
  };

  // Check if this is the new API structure (flat) or old structure (nested products)
  const isNewApiStructure = order.product_name && !order.products;

  // Helper to get order status text
  const getOrderStatus = () => {
    const status = order.order_status;
    switch (status) {
      case "0":
        return { text: "Pending", color: "yellow" };
      case "1":
        return { text: "Processing", color: "blue" };
      case "2":
        return { text: "Completed", color: "green" };
      case "3":
        return { text: "Cancelled", color: "red" };
      default:
        return { text: "Unknown", color: "gray" };
    }
  };

  const statusInfo = getOrderStatus();

  // Render for new API structure (flat)
  if (isNewApiStructure) {
    return (
      <div className="bg-white rounded-lg sm:rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden">
        <div className="p-3 sm:p-4 lg:p-6">
          {/* Header Section - Order ID and Status */}
          <div className="flex flex-col gap-3 mb-3 sm:mb-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <h3 className="text-base sm:text-lg font-semibold text-gray-900 truncate">
                  Order #{getOrderId()}
                </h3>
                {order.time && (
                  <p className="text-xs sm:text-sm text-gray-500 mt-1">
                    {new Date(order.time).toLocaleString()}
                  </p>
                )}
              </div>
            </div>

            {/* Status Badges */}
            <div className="flex flex-wrap gap-2">
              {order.order_status === "0" && (
                <span className="inline-flex px-2 sm:px-3 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-700 whitespace-nowrap">
                  {statusInfo.text}
                </span>
              )}
              {order.order_status === "1" && (
                <span className="inline-flex px-2 sm:px-3 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-700 whitespace-nowrap">
                  {statusInfo.text}
                </span>
              )}
              {order.order_status === "2" && (
                <span className="inline-flex px-2 sm:px-3 py-1 text-xs font-medium rounded-full bg-green-100 text-green-700 whitespace-nowrap">
                  {statusInfo.text}
                </span>
              )}
              {order.order_status === "3" && (
                <span className="inline-flex px-2 sm:px-3 py-1 text-xs font-medium rounded-full bg-red-100 text-red-700 whitespace-nowrap">
                  {statusInfo.text}
                </span>
              )}
              {!["0", "1", "2", "3"].includes(order.order_status || "") && (
                <span className="inline-flex px-2 sm:px-3 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700 whitespace-nowrap">
                  {statusInfo.text}
                </span>
              )}
              {order.on_hold === "1" && (
                <span className="inline-flex px-2 sm:px-3 py-1 text-xs font-medium rounded-full bg-orange-100 text-orange-700 whitespace-nowrap">
                  On Hold
                </span>
              )}
            </div>
          </div>

          {/* Product Section */}
          <div className="border border-gray-100 rounded-lg p-2 sm:p-3 lg:p-4 bg-gradient-to-r from-blue-50 to-indigo-50">
            <div className="bg-white rounded-lg p-3 sm:p-4 border border-gray-200">
              {/* Product Image and Title */}
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-3">
                {order.product_img && (
                  <div className="flex-shrink-0 w-full sm:w-20 md:w-24">
                    <img
                      src={order.product_img}
                      alt={order.product_name}
                      className="w-full sm:h-auto h-28 object-contain rounded-lg border border-gray-200 bg-white"
                    />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <ShoppingCart className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600 flex-shrink-0" />
                    <h4 className="font-semibold text-sm sm:text-base text-gray-900">
                      Product Details
                    </h4>
                  </div>

                  {/* Product Info Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm text-gray-500 mb-1">
                        Product Name
                      </p>
                      <p className="font-medium text-sm sm:text-base text-gray-900 break-words">
                        {order.product_name}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm text-gray-500 mb-1">
                        SKU
                      </p>
                      <p className="font-medium text-sm sm:text-base text-gray-900 break-words">
                        {order.product_sku}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm text-gray-500 mb-1">
                        Price
                      </p>
                      <p className="font-bold text-sm sm:text-base text-gray-900">
                        {formatCurrency(parseFloat(order.product_price || "0"))}
                      </p>
                    </div>
                    {order.product_category_name && (
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm text-gray-500 mb-1">
                          Category
                        </p>
                        <p className="font-medium text-sm sm:text-base text-gray-900 break-words">
                          {order.product_category_name}
                        </p>
                      </div>
                    )}
                    {order.tracking_number && (
                      <div className="min-w-0 sm:col-span-2">
                        <p className="text-xs sm:text-sm text-gray-500 mb-1">
                          Tracking Number
                        </p>
                        <p className="font-medium text-sm sm:text-base text-gray-900 break-all">
                          {order.tracking_number}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Product Description */}
                  {order.product_description && (
                    <div className="mt-3 pt-3 border-t border-gray-100">
                      <p className="text-xs sm:text-sm text-gray-500 mb-1">
                        Description
                      </p>
                      <p className="text-xs sm:text-sm text-gray-700 break-words">
                        {order.product_description}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render for old API structure (with nested products)
  return (
    <>
      <div className="bg-white rounded-lg sm:rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden">
        <div className="p-3 sm:p-4 lg:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-3 sm:mb-4 gap-2">
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900 truncate">
                Order #{getOrderId()}
              </h3>
            </div>
          </div>

          <div className="space-y-3 sm:space-y-4">
            {order.products?.map((product, index) => (
              <div
                key={index}
                className="border border-gray-100 rounded-lg p-2 sm:p-3 lg:p-4 bg-gradient-to-r from-blue-50 to-indigo-50"
              >
                <div className="space-y-3 sm:space-y-4">
                  {/* Current Product Section */}
                  <div className="bg-white rounded-lg p-3 sm:p-4 border border-gray-200">
                    <div className="flex items-center gap-2 mb-3">
                      <ShoppingCart className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600 flex-shrink-0" />
                      <h4 className="font-semibold text-sm sm:text-base text-gray-900">
                        Current Order Product
                      </h4>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm text-gray-500 mb-1">
                          Product Name
                        </p>
                        <p className="font-medium text-sm sm:text-base text-gray-900 break-words">
                          {product.name}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm text-gray-500 mb-1">
                          SKU
                        </p>
                        <p className="font-medium text-sm sm:text-base text-gray-900 break-words">
                          {product.sku}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Next Subscription Section */}
                  <div className="bg-white rounded-lg p-3 sm:p-4 border border-green-200">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 mb-3">
                      <div className="flex items-center gap-2">
                        <RefreshCw className="h-4 w-4 sm:h-5 sm:w-5 text-green-600 flex-shrink-0" />
                        <h4 className="font-semibold text-sm sm:text-base text-green-700">
                          Next Subscription
                        </h4>
                      </div>
                      <button
                        onClick={() => handleEditSubscription(product)}
                        className="flex items-center justify-center gap-2 px-3 py-1.5 text-xs sm:text-sm font-medium text-green-600 bg-green-50 border border-green-200 rounded-lg hover:bg-green-100 hover:border-green-300 transition-all duration-200 w-full sm:w-auto"
                        title="Edit subscription details"
                      >
                        <Edit className="h-3 w-3 sm:h-4 sm:w-4" />
                        Edit
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                      <div className="flex items-start gap-2">
                        <Calendar className="h-4 w-4 text-gray-500 flex-shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-gray-500 mb-1">
                            Recurring Date
                          </p>
                          <p className="text-xs sm:text-sm font-medium text-gray-900 break-words">
                            {product.recurring_date
                              ? new Date(
                                  product.recurring_date
                                ).toLocaleDateString()
                              : "Not set"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2">
                        <Package className="h-4 w-4 text-gray-500 flex-shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-gray-500 mb-1">
                            Next Product
                          </p>
                          <p className="text-xs sm:text-sm font-medium text-gray-900 break-words">
                            {product.next_subscription_product ||
                              "Same product"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2">
                        <DollarSign className="h-4 w-4 text-gray-500 flex-shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-gray-500 mb-1">
                            Next Price
                          </p>
                          <p className="text-xs sm:text-sm font-bold text-green-700">
                            {formatCurrency(
                              parseFloat(
                                product.next_subscription_product_price || "0"
                              )
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Edit Subscription Modal */}
      {editingProduct && (
        <EditSubscriptionModal
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false);
            setEditingProduct(null);
          }}
          orderId={getOrderId()}
          product={editingProduct}
          onUpdate={handleUpdateSubscription}
        />
      )}
    </>
  );
}

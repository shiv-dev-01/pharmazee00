import React, { useState, useEffect } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { userService } from "../lib/api/users";
import type { User, UserOrder } from "../lib/types/user";
import { useProductLineStore } from "../store/productLineStore";
import { toast } from "react-hot-toast";
import {
  ArrowLeft,
  User as UserIcon,
  Mail,
  Phone,
  Package,
  Calendar,
  DollarSign,
  Edit,
  RefreshCw,
  Clock,
  ShoppingCart,
} from "lucide-react";
import { formatCurrency } from "../lib/utils";
import { EditSubscriptionModal } from "../components/orders/EditSubscriptionModal";

export function UserDetailsPage() {
  const { customerId } = useParams<{ customerId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const selectedLine = useProductLineStore((state) => state.selectedLine);

  const [user, setUser] = useState<User | null>(location.state?.user || null);
  const [orders, setOrders] = useState<UserOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [editingProduct, setEditingProduct] = useState<{
    orderId: string;
    product: any;
  } | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  useEffect(() => {
    if (user) {
      fetchUserOrders();
    }
  }, [user]);

  const fetchUserOrders = async () => {
    if (!user) return;

    try {
      setOrdersLoading(true);
      const response = await userService.getUserOrders(
        selectedLine,
        user.email
      );
      setOrders(response.data);
    } catch (error) {
      toast.error("Failed to load user orders");
      console.error("Error fetching user orders:", error);
    } finally {
      setOrdersLoading(false);
      setLoading(false);
    }
  };

  const handleEditSubscription = (orderId: string, product: any) => {
    setEditingProduct({ orderId, product });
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

      // Refresh the orders to show updated data
      await fetchUserOrders();
    } catch (error) {
      toast.error("Failed to update subscription");
      console.error("Error updating subscription:", error);
    }
  };

  const getOrderStatusText = (status: string) => {
    switch (status) {
      case "1":
        return "Pending";
      case "2":
        return "Completed";
      case "3":
        return "Cancelled";
      default:
        return "Unknown";
    }
  };

  const getOrderStatusColor = (status: string) => {
    switch (status) {
      case "1":
        return "bg-yellow-100 text-yellow-800";
      case "2":
        return "bg-green-100 text-green-800";
      case "3":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <UserIcon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">
            User not found
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            The requested user could not be found.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <button
          onClick={() => navigate("/users")}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Users
        </button>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center space-x-4 mb-4">
            <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
              <UserIcon className="h-8 w-8 text-primary-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {user.first_name} {user.last_name}
              </h1>
              <p className="text-gray-600">Customer ID: {user.customer_id}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center space-x-3">
              <Mail className="h-5 w-5 text-gray-400" />
              <span className="text-gray-900">{user.email}</span>
            </div>
            <div className="flex items-center space-x-3">
              <Phone className="h-5 w-5 text-gray-400" />
              <span className="text-gray-900">{user.phone}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          Order History
        </h2>

        {ordersLoading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
          </div>
        ) : orders.length > 0 ? (
          <div className="space-y-6">
            {orders.map((order) => (
              <div
                key={order.order_id}
                className="bg-white rounded-lg border border-gray-200 p-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      Order #{order.order_id}
                    </h3>
                    <div className="flex items-center space-x-4 mt-2">
                      <div className="flex items-center space-x-2">
                        <Clock className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600">
                          {new Date(order.time).toLocaleDateString()}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded-full ${getOrderStatusColor(
                          order.order_status
                        )}`}
                      >
                        {getOrderStatusText(order.order_status)}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-gray-900">
                      {formatCurrency(parseFloat(order.product_price))}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  {order.products.map((product, index) => (
                    <div
                      key={index}
                      className="border border-gray-100 rounded-lg p-4 bg-gradient-to-r from-purple-50 to-pink-50"
                    >
                      <div className="space-y-4">
                        {/* Current Product Section */}
                        <div className="bg-white rounded-lg p-4 border border-gray-200">
                          <div className="flex items-center gap-2 mb-3">
                            <ShoppingCart className="h-5 w-5 text-purple-600" />
                            <h4 className="font-semibold text-gray-900">
                              Current Order Product
                            </h4>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <p className="text-sm text-gray-500">
                                Product Name
                              </p>
                              <p className="font-medium text-gray-900">
                                {product.product_name}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-500">SKU</p>
                              <p className="font-medium text-gray-900">
                                {product.sku}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Next Subscription Section */}
                        <div className="bg-white rounded-lg p-4 border border-green-200">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <RefreshCw className="h-5 w-5 text-green-600" />
                              <h4 className="font-semibold text-green-700">
                                Next Subscription
                              </h4>
                            </div>
                            <button
                              onClick={() =>
                                handleEditSubscription(order.order_id, product)
                              }
                              className="flex items-center gap-2 px-3 py-1 text-sm font-medium text-green-600 bg-green-50 border border-green-200 rounded-lg hover:bg-green-100 hover:border-green-300 transition-all duration-200"
                              title="Edit subscription details"
                            >
                              <Edit className="h-4 w-4" />
                              Edit
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-gray-500" />
                              <div>
                                <p className="text-xs text-gray-500">
                                  Recurring Date
                                </p>
                                <p className="text-sm font-medium text-gray-900">
                                  {new Date(
                                    product.recurring_date
                                  ).toLocaleDateString()}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <Package className="h-4 w-4 text-gray-500" />
                              <div>
                                <p className="text-xs text-gray-500">
                                  Next Product
                                </p>
                                <p className="text-sm font-medium text-gray-900">
                                  {product.next_subscription_product}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <DollarSign className="h-4 w-4 text-gray-500" />
                              <div>
                                <p className="text-xs text-gray-500">
                                  Next Price
                                </p>
                                <p className="text-sm font-bold text-green-700">
                                  {formatCurrency(
                                    parseFloat(
                                      product.next_subscription_product_price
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
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <Package className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">
              No orders found
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              This user hasn't placed any orders yet.
            </p>
          </div>
        )}
      </div>

      {/* Edit Subscription Modal */}
      {editingProduct && (
        <EditSubscriptionModal
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false);
            setEditingProduct(null);
          }}
          orderId={editingProduct.orderId}
          product={editingProduct.product}
          onUpdate={handleUpdateSubscription}
        />
      )}
    </div>
  );
}

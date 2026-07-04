import React, { useState } from "react";
import { X, Calendar, DollarSign, Save, Loader2 } from "lucide-react";
import { formatCurrency } from "../../lib/utils";
import type { UserOrderProduct } from "../../lib/types/user";

interface EditSubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string;
  product: UserOrderProduct;
  onUpdate: (data: {
    order_id: string;
    product_id: string;
    new_recurring_date: string;
    new_recurring_price: string;
  }) => Promise<void>;
}

export function EditSubscriptionModal({
  isOpen,
  onClose,
  orderId,
  product,
  onUpdate,
}: EditSubscriptionModalProps) {
  const [recurringDate, setRecurringDate] = useState(product.recurring_date);
  const [price, setPrice] = useState(product.next_subscription_product_price);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!recurringDate || !price) {
      return;
    }

    setIsLoading(true);
    try {
      await onUpdate({
        order_id: orderId,
        product_id: product.product_id,
        new_recurring_date: recurringDate,
        new_recurring_price: price,
      });
      onClose();
    } catch (error) {
      console.error("Error updating subscription:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            Edit Subscription Details
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Product Name
            </label>
            <p className="text-sm text-gray-900 bg-gray-50 px-3 py-2 rounded-md">
              {product.product_name}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              SKU
            </label>
            <p className="text-sm text-gray-900 bg-gray-50 px-3 py-2 rounded-md">
              {product.sku}
            </p>
          </div>

          <div>
            <label
              htmlFor="recurringDate"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              <Calendar className="inline h-4 w-4 mr-1" />
              Recurring Date
            </label>
            <input
              type="date"
              id="recurringDate"
              value={recurringDate}
              onChange={(e) => setRecurringDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label
              htmlFor="price"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              <DollarSign className="inline h-4 w-4 mr-1" />
              Price
            </label>
            <input
              type="number"
              id="price"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              step="0.01"
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              required
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-4 py-2 text-sm font-medium text-white bg-primary-600 border border-transparent rounded-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Update
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

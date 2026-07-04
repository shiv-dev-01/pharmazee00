import { formatCurrency } from '../../lib/utils';
import type { Order } from '../../lib/types/order';

interface AgentOrderCardProps {
  order: Order;
}

export function AgentOrderCard({ order }: AgentOrderCardProps) {
  // Get order total from API or calculate from products
  const getOrderTotal = () => {
    if (order.customer_info?.order_total) {
      return parseFloat(order.customer_info.order_total) || 0;
    }
    // Fallback: calculate from products if order_total not available
    if (!order.products || order.products.length === 0) return 0;
    return order.products.reduce((total, product) => {
      const price = parseFloat(product.price) || 0;
      const quantity = parseFloat(product.product_qty) || 0;
      return total + (price * quantity);
    }, 0);
  };

  const orderTotal = getOrderTotal();
  const agentCommission = order.customer_info?.agent_commission;
  const agentCommissionType = order.customer_info?.agent_commission_type;
  const agentCommissionAmount = order.customer_info?.agent_commission_amount;
  
  // Use agent_commission directly from API (it's already calculated)
  const commissionAmount = agentCommission ? parseFloat(agentCommission) : 0;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all duration-200">
      <div className="p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Order #{order.customer_info?.order_id}
            </h3>
            <p className="text-sm text-gray-500">
              {order.customer_info?.first_name} {order.customer_info?.last_name}
            </p>
            <p className="text-sm text-gray-500">{order.customer_info?.email_address}</p>
          </div>
        </div>
        
        <div className="space-y-2">
          {order.products?.map((product) => {
            const price = parseFloat(product.price) || 0;
            const quantity = parseFloat(product.product_qty) || 0;
            const productTotal = price * quantity;
            
            return (
              <div key={product.product_id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center py-2 border-t gap-2">
                <div className="flex-1">
                  <p className="font-medium">{product.name}</p>
                  <p className="text-sm text-gray-500">SKU: {product.sku}</p>
                  <p className="text-sm text-gray-500">
                    Billing: {product.billing_model.name}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-medium">{formatCurrency(price)}</p>
                  <p className="text-sm text-gray-500">Qty: {product.product_qty}</p>
                  <p className="text-sm text-gray-600 font-medium">
                    Subtotal: {formatCurrency(productTotal)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Order Total and Commission */}
        <div className="mt-4 pt-4 border-t-2 border-gray-300">
          <div className="flex justify-between items-center mb-2">
            <span className="text-lg font-semibold text-gray-900">Order Total:</span>
            <span className="text-lg font-bold text-primary-600">
              {formatCurrency(orderTotal)}
            </span>
          </div>
          {agentCommission && agentCommission !== "" && commissionAmount > 0 && (
            <div className="flex justify-between items-center pt-2 border-t border-gray-200">
              <span className="text-sm font-medium text-gray-700">
                Commission ({agentCommissionType === "dollar"
                  ? `$${agentCommissionAmount || ""}`
                  : `${agentCommissionAmount || ""}%`}):
              </span>
              <span className="text-sm font-bold text-green-600">
                {formatCurrency(commissionAmount)}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

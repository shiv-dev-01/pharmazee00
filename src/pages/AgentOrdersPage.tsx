import { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { FileText, Loader2, ArrowLeft, Download, Filter, X } from "lucide-react";
import { agentService } from "../lib/api/agents";
import { PaginationControls } from "../components/ui/pagination/PaginationControls";
import type { Order, OrderListPagination } from "../lib/types/order";
import { formatCurrency } from "../lib/utils";
import toast from "react-hot-toast";

interface ProductSales {
  productId: string;
  productName: string;
  sku: string;
  totalQuantity: number;
  totalSales: number;
}

export function AgentOrdersPage() {
  const { agentId } = useParams<{ agentId: string }>();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]); // Paginated orders for table
  const [pagination, setPagination] = useState<OrderListPagination | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(5);
  const [agentName, setAgentName] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [showProductSales, setShowProductSales] = useState(false);

  // Load paginated orders for table
  useEffect(() => {
    const loadOrders = async () => {
      if (!agentId) {
        toast.error("Agent ID is required");
        navigate("/agents");
        return;
      }

      setIsLoading(true);
      try {
        const agentIdNum = parseInt(agentId, 10);
        const response = await agentService.getAgentOrders(agentIdNum, currentPage, perPage);
        if (response.status === 1) {
          setOrders(response.data);
          setPagination(response.pagination);
        } else {
          toast.error(response.message || "Failed to load orders");
        }
      } catch (error) {
        toast.error("Failed to load orders");
        console.error("Error loading orders:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadOrders();
  }, [agentId, currentPage, perPage, navigate]);

  // Fetch agent name for display
  useEffect(() => {
    const fetchAgentInfo = async () => {
      try {
        const response = await agentService.getAllAgents();
        if (response.status === 1) {
          const agent = response.data.find((a) => a.id === parseInt(agentId || "0", 10));
          if (agent) {
            setAgentName(agent.name);
          }
        }
      } catch (error) {
        console.error("Error fetching agent info:", error);
      }
    };

    if (agentId) {
      fetchAgentInfo();
    }
  }, [agentId]);

  // Filter orders by date (based on current page data)
  const filteredOrders = useMemo(() => {
    if (!startDate && !endDate) return orders;

    return orders.filter((order) => {
      const orderDate = order.customer_info?.order_date || "";
      if (!orderDate) return false;

      // Parse date from order_date field (format: "2026-03-16 16:48:35")
      let date: Date | null = null;
      try {
        date = new Date(orderDate);
        if (isNaN(date.getTime())) {
          return true; // Include if we can't parse
        }
      } catch {
        return true; // Include if we can't parse
      }

      if (startDate && date < new Date(startDate)) return false;
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999); // Include entire end date
        if (date > end) return false;
      }

      return true;
    });
  }, [orders, startDate, endDate]);

  // Calculate order totals
  const getOrderTotal = (order: Order): number => {
    if (order.customer_info?.order_total) {
      return parseFloat(order.customer_info.order_total) || 0;
    }
    if (!order.products || order.products.length === 0) return 0;
    return order.products.reduce((total, product) => {
      const price = parseFloat(product.price) || 0;
      const quantity = parseFloat(product.product_qty) || 0;
      return total + (price * quantity);
    }, 0);
  };

  // Calculate total sales statistics (based on current page data)
  const totalSalesCount = filteredOrders.length;
  const totalSalesAmount = useMemo(() => {
    return filteredOrders.reduce((total, order) => {
      return total + getOrderTotal(order);
    }, 0);
  }, [filteredOrders]);

  // Calculate sales per product (based on current page data)
  const productSales = useMemo(() => {
    const productMap = new Map<string, ProductSales>();

    filteredOrders.forEach((order) => {
      if (!order.products) return;

      order.products.forEach((product) => {
        const key = product.product_id || product.sku;
        const price = parseFloat(product.price) || 0;
        const quantity = parseFloat(product.product_qty) || 0;
        const productTotal = price * quantity;

        if (productMap.has(key)) {
          const existing = productMap.get(key)!;
          existing.totalQuantity += quantity;
          existing.totalSales += productTotal;
        } else {
          productMap.set(key, {
            productId: product.product_id || "",
            productName: product.name || "Unknown Product",
            sku: product.sku || "",
            totalQuantity: quantity,
            totalSales: productTotal,
          });
        }
      });
    });

    return Array.from(productMap.values()).sort((a, b) => b.totalSales - a.totalSales);
  }, [filteredOrders]);

  // CSV Export
  const exportToCSV = () => {
    const headers = [
      "Order ID",
      "Customer Name",
      "Email",
      "Date",
      "Products",
      "Order Total",
      "Commission",
    ];

    const rows = filteredOrders.map((order) => {
      const products = order.products
        ?.map((p) => `${p.name} (Qty: ${p.product_qty})`)
        .join("; ") || "N/A";
      const orderTotal = getOrderTotal(order);
      const commission = order.customer_info?.agent_commission
        ? parseFloat(order.customer_info.agent_commission) || 0
        : 0;

      return [
        order.customer_info?.order_id || "",
        `${order.customer_info?.first_name || ""} ${order.customer_info?.last_name || ""}`.trim(),
        order.customer_info?.email_address || "",
        order.customer_info?.order_date || "",
        products,
        orderTotal.toFixed(2),
        commission.toFixed(2),
      ];
    });

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `agent-orders-${agentName || agentId}-${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePerPageChange = (newPerPage: number) => {
    setPerPage(newPerPage);
    setCurrentPage(1); // Reset to first page when changing per page
  };

  const clearDateFilters = () => {
    setStartDate("");
    setEndDate("");
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate("/agents")}
          className="flex items-center text-gray-600 hover:text-primary-600 mb-4 transition-colors duration-200"
        >
          <ArrowLeft className="h-5 w-5 mr-2" />
          Back to Agents
        </button>
        <div className="flex items-center gap-3 mb-3">
          <div className="p-2 bg-primary-100 rounded-lg">
            <FileText className="h-6 w-6 text-primary-600" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary-600 to-secondary-600">
              Agent Orders
            </h1>
            {agentName && (
              <p className="text-gray-600 text-sm mt-1">
                Orders for {agentName}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Filters and Stats */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6 mb-6">
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-3">
            <Filter className="h-5 w-5 text-gray-500" />
            <h3 className="font-semibold text-gray-700">Filters</h3>
          </div>

          {/* Info Note */}
          <div className="bg-blue-50 border border-blue-200 rounded-md p-3 mb-4">
            <p className="text-xs text-blue-800">
              <strong>Note:</strong> Filters, statistics, and CSV export are based on the current page table data only.
            </p>
          </div>

          {/* Date Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-2 flex-1">
              <label className="text-sm text-gray-600 whitespace-nowrap">From:</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div className="flex items-center gap-2 flex-1">
              <label className="text-sm text-gray-600 whitespace-nowrap">To:</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            {(startDate || endDate) && (
              <button
                onClick={clearDateFilters}
                className="flex items-center justify-center gap-1 px-3 py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
              >
                <X className="h-4 w-4" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Statistics and Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-4 mb-4">
          {/* Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
            <div className="bg-primary-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-1">Total Sales Count</p>
              <p className="text-2xl font-bold text-primary-600">{totalSalesCount}</p>
            </div>
            <div className="bg-green-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-1">Total Sales Amount</p>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(totalSalesAmount)}</p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3 lg:min-w-[200px] xl:min-w-0">
            <button
              onClick={() => setShowProductSales(!showProductSales)}
              className="w-full sm:w-auto lg:w-full xl:w-auto px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md text-sm font-medium transition-colors"
            >
              {showProductSales ? "Hide" : "Show"} Product Sales
            </button>
            <button
              onClick={exportToCSV}
              className="w-full sm:w-auto lg:w-full xl:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-md text-sm font-medium transition-colors"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>
        </div>
      </div>

      {/* Product Sales Table */}
      {showProductSales && productSales.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Total Sales per Product</h3>
          <div className="overflow-x-auto -mx-4 sm:mx-0">
            <div className="inline-block min-w-full align-middle">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Product Name
                    </th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      SKU
                    </th>
                    <th className="px-4 sm:px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total Quantity
                    </th>
                    <th className="px-4 sm:px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total Sales
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {productSales.map((product, index) => (
                    <tr key={product.productId || index} className="hover:bg-gray-50">
                      <td className="px-4 sm:px-6 py-4 text-sm font-medium text-gray-900">
                        <div className="max-w-xs truncate" title={product.productName}>
                          {product.productName}
                        </div>
                      </td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {product.sku}
                      </td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                        {product.totalQuantity}
                      </td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900 text-right">
                        {formatCurrency(product.totalSales)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Orders Table */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
          <span className="ml-2 text-gray-600">Loading orders...</span>
        </div>
      ) : filteredOrders.length > 0 ? (
        <div>
          {/* Mobile Card View */}
          <div className="md:hidden space-y-4">
            {filteredOrders
              .filter((order) => order.customer_info && order.products)
              .map((order, index) => {
                const orderTotal = getOrderTotal(order);
                const commission = order.customer_info?.agent_commission
                  ? parseFloat(order.customer_info.agent_commission) || 0
                  : 0;

                return (
                  <div
                    key={order.customer_info?.order_id || `order-${index}`}
                    className="bg-white rounded-lg border border-gray-200 shadow-sm p-4"
                  >
                    <div className="flex items-start justify-between mb-3 pb-3 border-b border-gray-200">
                      <div>
                        <h3 className="text-base font-semibold text-gray-900">
                          Order #{order.customer_info?.order_id}
                        </h3>
                        <p className="text-sm text-gray-600 mt-1">
                          {order.customer_info?.first_name} {order.customer_info?.last_name}
                        </p>
                        <p className="text-xs text-gray-500 mt-1 break-all">
                          {order.customer_info?.email_address}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-500">
                          {order.customer_info?.order_date
                            ? new Date(order.customer_info.order_date).toLocaleDateString("en-US", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })
                            : "N/A"}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2 mb-3">
                      <p className="text-xs font-medium text-gray-700 uppercase tracking-wide">Products</p>
                      {order.products?.map((product, pIndex) => (
                        <div key={product.product_id || pIndex} className="bg-gray-50 rounded p-2">
                          <p className="text-sm font-medium text-gray-900">{product.name}</p>
                          <div className="flex justify-between items-center mt-1">
                            <p className="text-xs text-gray-500">SKU: {product.sku}</p>
                            <div className="text-right">
                              <p className="text-xs text-gray-600">
                                Qty: {product.product_qty} × {formatCurrency(parseFloat(product.price) || 0)}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-gray-200 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium text-gray-700">Order Total:</span>
                        <span className="text-base font-semibold text-gray-900">
                          {formatCurrency(orderTotal)}
                        </span>
                      </div>
                      {commission > 0 && (
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-gray-700">Commission:</span>
                          <span className="text-sm font-semibold text-green-600">
                            {formatCurrency(commission)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Order ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Email
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Products
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Order Total
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Commission
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredOrders
                    .filter((order) => order.customer_info && order.products)
                    .map((order, index) => {
                      const orderTotal = getOrderTotal(order);
                      const commission = order.customer_info?.agent_commission
                        ? parseFloat(order.customer_info.agent_commission) || 0
                        : 0;

                      return (
                        <tr key={order.customer_info?.order_id || `order-${index}`} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            #{order.customer_info?.order_id}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {order.customer_info?.first_name} {order.customer_info?.last_name}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {order.customer_info?.email_address}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {order.customer_info?.order_date
                              ? new Date(order.customer_info.order_date).toLocaleDateString("en-US", {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              })
                              : "N/A"}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900">
                            <div className="space-y-1">
                              {order.products?.map((product, pIndex) => (
                                <div key={product.product_id || pIndex} className="text-xs">
                                  <span className="font-medium">{product.name}</span>
                                  <span className="text-gray-500 ml-2">
                                    (Qty: {product.product_qty}, {formatCurrency(parseFloat(product.price) || 0)})
                                  </span>
                                </div>
                              ))}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900 text-right">
                            {formatCurrency(orderTotal)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-green-600 text-right">
                            {commission > 0 ? formatCurrency(commission) : "-"}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {pagination && (
            <div className="mt-8 mb-12">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-2">
                  <label className="text-sm text-gray-600 whitespace-nowrap">
                    Show per page:
                  </label>
                  <select
                    value={perPage}
                    onChange={(e) => handlePerPageChange(Number(e.target.value))}
                    className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    {/* <option value={100}>100</option> */}
                  </select>
                </div>
                <PaginationControls
                  currentPage={pagination.current_page}
                  totalPages={pagination.total_pages}
                  onPageChange={handlePageChange}
                />
              </div>
              <div className="mt-4 text-center text-sm text-gray-500">
                Showing page {pagination.current_page} of{" "}
                {pagination.total_pages} ({pagination.total_records} total
                orders)
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-lg shadow-sm border border-gray-200">
          <FileText className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-lg font-medium text-gray-900">
            No orders found
          </h3>
          <p className="mt-1 text-gray-500">
            {startDate || endDate
              ? "No orders match the selected date range."
              : "This agent has no orders yet."}
          </p>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import { FileText, Loader2, Hash, Mail } from "lucide-react";
import { orderService } from "../../lib/api/services/orders";
import { useProductLineStore } from "../../store/productLineStore";
import { OrderCard } from "../../components/orders/OrderCard";
import { PaginationControls } from "../../components/ui/pagination/PaginationControls";
import type { Order, OrderListPagination } from "../../lib/types/order";
import toast from "react-hot-toast";

type SearchType = "order_id" | "email";

export function OrderListPage() {
  const { selectedLine } = useProductLineStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [pagination, setPagination] = useState<OrderListPagination | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchType, setSearchType] = useState<SearchType>("order_id");
  const [searchValue, setSearchValue] = useState("");
  const [debouncedSearchValue, setDebouncedSearchValue] = useState("");

  // Debounce search value
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchValue(searchValue);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchValue]);

  // Load orders
  useEffect(() => {
    const loadOrders = async () => {
      if (!selectedLine) return;

      setIsLoading(true);
      try {
        const response = await orderService.getOrders(
          selectedLine,
          currentPage
        );
        if (response.status === 1) {
          setOrders(response.data);
          setPagination(response.pagination);
        } else {
          toast.error(response.message || "Failed to load orders");
        }
      } catch (error) {
        toast.error("Failed to load orders");
      } finally {
        setIsLoading(false);
      }
    };

    loadOrders();
  }, [selectedLine, currentPage]);

  // Filter orders based on search
  const filteredOrders = orders.filter((order) => {
    if (!debouncedSearchValue.trim()) return true;

    const searchLower = debouncedSearchValue.toLowerCase().trim();

    if (searchType === "order_id") {
      const orderId = order.customer_info?.order_id || "";
      return orderId.toLowerCase().includes(searchLower);
    } else if (searchType === "email") {
      const email = order.customer_info?.email_address || "";
      return email.toLowerCase().includes(searchLower);
    }

    return true;
  });

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-3">
          <div className="p-2 bg-primary-100 rounded-lg">
            <FileText className="h-6 w-6 text-primary-600" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary-600 to-secondary-600">
            Orders
          </h1>
        </div>
        <p className="text-gray-600 text-lg">
          View and manage all customer orders
        </p>
      </div>

      {/* Product Line Selector */}
      {/* <ProductLineSelector /> */}

      {/* Search Section */}
      <div className="mb-6 space-y-4">
        {/* Search Type Selector */}
        {/* <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setSearchType("order_id");
              setSearchValue("");
              setCurrentPage(1);
            }}
            className={`px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 ${
              searchType === "order_id"
                ? "bg-primary-600 text-white shadow-md"
                : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
            }`}
          >
            <Hash className="inline h-4 w-4 mr-2" />
            Order ID
          </button>
          <button
            onClick={() => {
              setSearchType("email");
              setSearchValue("");
              setCurrentPage(1);
            }}
            className={`px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 ${
              searchType === "email"
                ? "bg-primary-600 text-white shadow-md"
                : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
            }`}
          >
            <Mail className="inline h-4 w-4 mr-2" />
            Email
          </button>
        </div> */}

        {/* Search Input */}
        <div className="relative max-w-md">
          <input
            type="text"
            placeholder={
              searchType === "order_id"
                ? "Search by Order ID..."
                : "Search by Email..."
            }
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
          />
          {searchType === "order_id" ? (
            <Hash className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
          ) : (
            <Mail className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
          )}
        </div>
      </div>

      {/* Orders List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
          <span className="ml-2 text-gray-600">Loading orders...</span>
        </div>
      ) : filteredOrders.length > 0 ? (
        <div>
          <div className="grid grid-cols-1 gap-4 mb-6">
            {filteredOrders.map((order, index) => (
              <OrderCard
                key={order.customer_info?.order_id || `order-${index}`}
                order={order}
              />
            ))}
          </div>

          {/* Pagination */}
          {pagination && !debouncedSearchValue && (
            <div className="mt-8 mb-12">
              <PaginationControls
                currentPage={pagination.current_page}
                totalPages={pagination.total_pages}
                onPageChange={handlePageChange}
              />
              <div className="mt-4 text-center text-sm text-gray-500">
                Showing page {pagination.current_page} of{" "}
                {pagination.total_pages} ({pagination.total_records} total
                orders)
              </div>
            </div>
          )}

          {/* Show filtered count */}
          {debouncedSearchValue && (
            <div className="mt-4 text-center text-sm text-gray-500">
              Found {filteredOrders.length} order
              {filteredOrders.length !== 1 ? "s" : ""} matching "
              {debouncedSearchValue}"
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-12">
          <FileText className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-lg font-medium text-gray-900">
            No orders found
          </h3>
          <p className="mt-1 text-gray-500">
            {debouncedSearchValue
              ? `No orders found matching "${debouncedSearchValue}". Try searching with a different ${
                  searchType === "order_id" ? "Order ID" : "Email"
                }.`
              : orders.length === 0
              ? "No orders available."
              : `Enter ${
                  searchType === "order_id" ? "an Order ID" : "an Email"
                } to search for orders.`}
          </p>
        </div>
      )}
    </div>
  );
}

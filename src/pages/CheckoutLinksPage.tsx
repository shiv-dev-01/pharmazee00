import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  ExternalLink,
  Copy,
  Eye,
  Calendar,
  User,
  CreditCard,
} from "lucide-react";

interface CheckoutLink {
  checkout_link_id: number;
  product_id: string;
  email: string;
  status: number;
  user_data: {
    call_center_value: string;
    billingSameAsShipping: string;
    email: string;
    first_name: string;
    last_name: string;
    phone: string;
    address: string;
    city_name: string;
    state_name: string;
    zip_code: string;
    card_type: string;
    card_no: string;
    ex_month: string;
    ex_year: string;
    cvv_no: string;
    card_holder_name: string;
    product_id: string[];
    product_price: string[];
    original_price: string[];
    gateway_id: string[];
    billing_model_id: string[];
    promoCodes: string[];
    admin_id: string;
    next_billing_date?: string;
  };
  checkout_link: string;
  created_at: string;
  updated_at: string;
}

interface ApiResponse {
  status: number;
  message: string;
  data: CheckoutLink[];
}

const API_URL =
  "https://panel.whitelabelmd.com/pharmazee/api/get_all_checkout_links";

export const CheckoutLinksPage: React.FC = () => {
  const [checkoutLinks, setCheckoutLinks] = useState<CheckoutLink[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCheckoutLinks = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await axios.get<ApiResponse>(API_URL);
        if (response.data.status === 1) {
          setCheckoutLinks(response.data.data);
        } else {
          setError("Failed to fetch checkout links");
        }
      } catch (err) {
        setError("Failed to fetch checkout links");
        console.error("Error fetching checkout links:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchCheckoutLinks();
  }, []);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // You could add a toast notification here
  };

  const getStatusBadge = (status: number) => {
    if (status === 0) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
          Pending
        </span>
      );
    } else if (status === 1) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
          Completed
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
          Unknown
        </span>
      );
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          <span className="ml-2 text-gray-600">Loading checkout links...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 text-primary-700">
        Generated Checkout Links
      </h1>

      <div className="bg-white shadow rounded-lg">
        {checkoutLinks.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-gray-500">No checkout links found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Products
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Created
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {checkoutLinks.map((link) => (
                  <tr key={link.checkout_link_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      #{link.checkout_link_id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <User className="h-4 w-4 text-gray-400 mr-2" />
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {link.user_data.first_name}{" "}
                            {link.user_data.last_name}
                          </div>
                          <div className="text-sm text-gray-500">
                            {link.user_data.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {link.user_data.product_id.length} product(s)
                      </div>
                      <div className="text-sm text-gray-500">
                        IDs: {link.user_data.product_id.join(", ")}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(link.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                        <div className="text-sm text-gray-900">
                          {formatDate(link.created_at)}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <a
                          href={link.checkout_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary-600 hover:text-primary-900 flex items-center"
                        >
                          <ExternalLink className="h-4 w-4 mr-1" />
                          View
                        </a>
                        <button
                          onClick={() => copyToClipboard(link.checkout_link)}
                          className="text-gray-600 hover:text-gray-900 flex items-center"
                        >
                          <Copy className="h-4 w-4 mr-1" />
                          Copy
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default CheckoutLinksPage;

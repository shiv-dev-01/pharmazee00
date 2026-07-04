import React, { useEffect } from "react";
import { CustomerSection } from "./CustomerSection";
import { AddressSection } from "./AddressSection";
import { ProductPaymentSection } from "./ProductPaymentSection";
import { ProductBillingSection } from "./ProductBillingSection";
import { ProductCouponSection } from "./ProductCouponSection";
import { ShippingMethodSection } from "./ShippingMethodSection";
import { PaymentSection } from "./PaymentSection";
import { OrderSummary } from "./OrderSummary";
import { useOrderStore } from "../../store/orderStore";
import {
  ArrowRight,
  Loader2,
  ExternalLink,
  X,
  Copy,
  Check,
} from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import { formatCurrency } from "../../lib/utils";
import bottleImg from "../../assets/bottel_img.png";
import { ProductDropdown } from "./product/ProductDropdown";
import { SelectedProducts } from "./product/SelectedProducts";
import { useProductSelection } from "../../lib/hooks/useProductSelection";
import { useProductList } from "../../lib/hooks/useProductList";
import { useProductLineStore } from "../../store/productLineStore";
import { productService } from "../../lib/api/services/products";
import { useAuthStore } from "../../store";

const emptyAddress = {
  firstName: "",
  lastName: "",
  street: "",
  city: "",
  state: "",
  zipCode: "",
  country: "",
  email: "",
  phone: "",
};

interface CheckoutLinkData {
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
  };
  checkout_link: string;
  created_at: string;
  updated_at: string;
}

interface OrderFormProps {
  initialCustomer?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
  };
  onSuccess?: () => void;
}

export const OrderForm: React.FC<OrderFormProps> = ({
  initialCustomer,
  onSuccess,
}) => {
  const {
    createOrder,
    isSubmitting,
    setCustomer,
    reset,
    customer,
    products,
    payment,
    productGateways,
    productBillingModels,
    productCoupons,
    setPayment,
    addProduct,
    removeProduct,
    setProductGateway,
    setProductBillingModel,
  } = useOrderStore();

  const [isGenerating, setIsGenerating] = React.useState(false);
  const [existingCheckoutLink, setExistingCheckoutLink] =
    React.useState<CheckoutLinkData | null>(null);
  const [isLoadingCheckoutData, setIsLoadingCheckoutData] =
    React.useState(false);
  const [buttonText, setButtonText] = React.useState("Generate Order");

  // New state for checkout link modal
  const [showCheckoutLinkModal, setShowCheckoutLinkModal] =
    React.useState(false);
  const [generatedCheckoutLink, setGeneratedCheckoutLink] = React.useState("");
  const [isCopied, setIsCopied] = React.useState(false);

  // Add ref to prevent multiple API calls
  const hasLoadedData = React.useRef(false);
  const isProcessingProducts = React.useRef(false);

  // Add state for next checkin date
  const [nextCheckinDate, setNextCheckinDate] = React.useState<string>("");

  // Copy to clipboard function
  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setIsCopied(true);
      toast.success("Checkout link copied to clipboard!");
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      toast.error("Failed to copy to clipboard");
    }
  };

  // Load existing checkout link data
  useEffect(() => {
    const loadCheckoutData = async () => {
      if (!initialCustomer?.email || hasLoadedData.current) {
        console.log("Skipping API call - already loaded or no email");
        return;
      }

      console.log("Starting API call for email:", initialCustomer.email);
      hasLoadedData.current = true;
      setIsLoadingCheckoutData(true);
      try {
        const response = await axios.post(
          "https://panel.whitelabelmd.com/pharmazee/api/get_user_checkout_links",
          { email: initialCustomer.email }
        );

        console.log("API Response:", response.data);

        if (
          response.data.status === 1 &&
          response.data.data &&
          response.data.data.length > 0
        ) {
          // Data exists in API - use this data
          const checkoutData = response.data.data[0];
          setExistingCheckoutLink(checkoutData);

          if (checkoutData.status === 0) {
            setButtonText("Update Order");
          }

          // Auto-populate form fields with API data
          if (checkoutData.user_data) {
            const userData = checkoutData.user_data;
            console.log("Using API data for auto-population:", userData);

            // Populate customer data with proper structure
            const customerData = {
              firstName: userData.first_name || "",
              lastName: userData.last_name || "",
              email: userData.email || "",
              phone: userData.phone || "",
              shippingAddress: {
                firstName: userData.first_name || "",
                lastName: userData.last_name || "",
                street: userData.address || "",
                city: userData.city_name || "",
                state: userData.state_name || "",
                zipCode: userData.zip_code || "",
                country: "US",
                email: userData.email || "",
                phone: userData.phone || "",
              },
              billingAddress: {
                firstName: userData.first_name || "",
                lastName: userData.last_name || "",
                street: userData.address || "",
                city: userData.city_name || "",
                state: userData.state_name || "",
                zipCode: userData.zip_code || "",
                country: "US",
                email: userData.email || "",
                phone: userData.phone || "",
              },
            };

            console.log("Setting customer data from API:", customerData);
            setCustomer(customerData);

            // Populate payment data
            const paymentData = {
              cardType: userData.card_type || "",
              cardNumber: userData.card_no || "",
              expiryDate: `${userData.ex_month || ""}/${userData.ex_year || ""
                }`,
              cvv: userData.cvv_no || "",
              cardholderName: userData.card_holder_name || "",
            };

            console.log("Setting payment data from API:", paymentData);
            setPayment(paymentData);

            // Auto-fill next billing date if available
            if (userData.next_billing_date) {
              console.log(
                "Found next billing date in API:",
                userData.next_billing_date
              );
              // Extract just the date part from the API response to avoid timezone issues
              const datePart = userData.next_billing_date.split(" ")[0];
              console.log("Setting next billing date:", datePart);
              setNextCheckinDate(datePart);
            }

            // Add products based on product_id array - find actual products
            if (
              userData.product_id &&
              userData.product_id.length > 0 &&
              !isProcessingProducts.current
            ) {
              isProcessingProducts.current = true;
              console.log(
                "Adding products from API user_data.product_id:",
                userData.product_id
              );
              console.log(
                "Current products before clearing:",
                products.map((p) => ({
                  id: p.product_id,
                  name: p.product_name,
                }))
              );

              // Clear ALL existing products first - remove them one by one
              console.log("Clearing ALL existing products");
              const currentProducts = [...products]; // Create a copy to avoid closure issues
              const allProductIds = currentProducts.map((p) =>
                p.product_id.toString()
              );
              console.log("Product IDs to remove:", allProductIds);

              // Remove all products
              for (const productId of allProductIds) {
                console.log("Removing product ID:", productId);
                removeProduct(productId);
              }

              // Wait for all products to be cleared
              await new Promise((resolve) => setTimeout(resolve, 300));

              // Get fresh products state after clearing
              const freshProducts = useOrderStore.getState().products;
              console.log(
                "Products after clearing:",
                freshProducts.map((p) => ({
                  id: p.product_id,
                  name: p.product_name,
                }))
              );

              // Handle both string and array formats for product_id from user_data
              let productIds: string[] = [];
              if (typeof userData.product_id === "string") {
                // If product_id is a string like "11,9", split it
                productIds = userData.product_id
                  .split(",")
                  .map((id: string) => id.trim());
              } else if (Array.isArray(userData.product_id)) {
                // If product_id is already an array
                productIds = userData.product_id;
              }

              console.log("Processed product IDs from user_data:", productIds);

              // Load all products first to find the actual products
              try {
                const productLine = useProductLineStore.getState().selectedLine;
                if (productLine) {
                  const productResponse = await productService.getProducts(
                    productLine
                  );
                  if (productResponse.status === 1 && productResponse.product) {
                    const allProducts = productResponse.product;
                    console.log(
                      "All available products:",
                      allProducts.map((p: any) => ({
                        id: p.product_id,
                        name: p.product_name,
                      }))
                    );

                    // Create a Set to track which products we've already added
                    const addedProductIds = new Set<string>();

                    // Find and add the actual products
                    for (let index = 0; index < productIds.length; index++) {
                      const productId = productIds[index];
                      console.log(
                        `Processing product ID ${index + 1}/${productIds.length
                        }:`,
                        productId
                      );

                      // Skip if we've already added this product ID
                      if (addedProductIds.has(productId)) {
                        console.log(
                          `Product ID ${productId} already processed, skipping`
                        );
                        continue;
                      }

                      const actualProduct = allProducts.find(
                        (p) => p.product_id.toString() === productId
                      );

                      if (actualProduct) {
                        console.log("Found actual product:", actualProduct);

                        // Check if product is already in the store
                        const currentProducts =
                          useOrderStore.getState().products;
                        const alreadyExists = currentProducts.some(
                          (p) => p.product_id.toString() === productId
                        );

                        if (alreadyExists) {
                          console.log(
                            `Product ID ${productId} already exists in store, skipping`
                          );
                          addedProductIds.add(productId);
                          continue;
                        }

                        // Add the actual product with custom price from API
                        const productToAdd = {
                          ...actualProduct,
                          custom_price: parseFloat(
                            userData.product_price[index] || "0"
                          ),
                          quantity: 1,
                        };

                        console.log("Adding actual product:", productToAdd);
                        addProduct(productToAdd);

                        // Mark this product ID as added
                        addedProductIds.add(productId);

                        // Wait a bit for product to be added
                        await new Promise((resolve) =>
                          setTimeout(resolve, 150)
                        );

                        // Get fresh products state after adding
                        const updatedProducts =
                          useOrderStore.getState().products;
                        console.log(
                          "Products after adding:",
                          updatedProducts.map((p) => ({
                            id: p.product_id,
                            name: p.product_name,
                          }))
                        );

                        // Set gateway and billing model for this product
                        const gatewayId = parseInt(
                          userData.gateway_id[index] || "1"
                        );
                        const billingModelId =
                          userData.billing_model_id[index] || "3";

                        setProductGateway(actualProduct.product_id, {
                          gateway_id: gatewayId,
                          name: `Gateway ${gatewayId}`,
                        });
                        setProductBillingModel(actualProduct.product_id, {
                          id: billingModelId,
                          name: `Billing Model ${billingModelId}`,
                          bill_by_type: "monthly",
                          bill_by_type_id: "1",
                          interval_day: "1",
                          interval_week: "1",
                          preserve_quantity: "1",
                          bill_by_days: "30",
                          expire_cycles: "12",
                          buffer_days: "7",
                          frequency_dates: [],
                        });
                      } else {
                        console.log(
                          `Product with ID ${productId} not found in available products`
                        );
                      }
                    }
                  }
                }
              } catch (error) {
                console.error("Error loading products:", error);
              }

              console.log(
                "Final products after API processing:",
                products.map((p: any) => ({
                  id: p.product_id,
                  name: p.product_name,
                }))
              );

              // Reset the processing flag
              isProcessingProducts.current = false;
            }
          }
        } else {
          // No data in API - use intake data
          console.log("No API data found, using intake data:", initialCustomer);
          setButtonText("Generate Order");

          // Use the intake data that was passed to the component
          const customerData = {
            firstName: initialCustomer.firstName || "",
            lastName: initialCustomer.lastName || "",
            email: initialCustomer.email || "",
            phone: initialCustomer.phone || "",
            shippingAddress: {
              firstName: initialCustomer.firstName || "",
              lastName: initialCustomer.lastName || "",
              street: "",
              city: "",
              state: "",
              zipCode: "",
              country: "US",
              email: initialCustomer.email || "",
              phone: initialCustomer.phone || "",
            },
            billingAddress: {
              firstName: initialCustomer.firstName || "",
              lastName: initialCustomer.lastName || "",
              street: "",
              city: "",
              state: "",
              zipCode: "",
              country: "US",
              email: initialCustomer.email || "",
              phone: initialCustomer.phone || "",
            },
          };

          console.log("Setting customer data from intake:", customerData);
          setCustomer(customerData);

          // Reset payment data for new order
          setPayment({
            cardType: "",
            cardNumber: "",
            expiryDate: "",
            cvv: "",
            cardholderName: "",
          });
        }
      } catch (error) {
        console.error("Error loading checkout data:", error);
        // Fallback to intake data on error
        console.log("Error occurred, using intake data:", initialCustomer);
        setCustomer({
          firstName: initialCustomer.firstName || "",
          lastName: initialCustomer.lastName || "",
          email: initialCustomer.email || "",
          phone: initialCustomer.phone || "",
          shippingAddress: {
            firstName: initialCustomer.firstName || "",
            lastName: initialCustomer.lastName || "",
            street: "",
            city: "",
            state: "",
            zipCode: "",
            country: "US",
            email: initialCustomer.email || "",
            phone: initialCustomer.phone || "",
          },
          billingAddress: {
            firstName: initialCustomer.firstName || "",
            lastName: initialCustomer.lastName || "",
            street: "",
            city: "",
            state: "",
            zipCode: "",
            country: "US",
            email: initialCustomer.email || "",
            phone: initialCustomer.phone || "",
          },
        });
      } finally {
        setIsLoadingCheckoutData(false);
      }
    };

    loadCheckoutData();

    // Cleanup function to reset the flags when component unmounts
    return () => {
      hasLoadedData.current = false;
      isProcessingProducts.current = false;
    };
  }, [
    initialCustomer?.email,
    setCustomer,
    setPayment,
    addProduct,
    setProductGateway,
    setProductBillingModel,
  ]);

  // Custom ProductSection for OrderForm (read-only, no dropdown)
  const OrderFormProductSection = () => {
    const {
      products = [],
      removeProduct,
      updateProductCustomPrice,
      addProduct,
    } = useOrderStore();
    const {
      isOpen,
      setIsOpen,
      searchTerm,
      setSearchTerm,
      handleProductSelect,
    } = useProductSelection();

    const {
      filteredProducts,
      isLoading,
      products: allProducts,
    } = useProductList(searchTerm);

    // Log current products whenever they change
    useEffect(() => {
      console.log(
        "OrderForm - Current selected products:",
        products.map((p) => ({ id: p.product_id, name: p.product_name }))
      );
    }, [products]);

    return (
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4">Products</h2>

        <div className="mb-6">
          <ProductDropdown
            isOpen={isOpen}
            onToggle={() => setIsOpen(!isOpen)}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            products={filteredProducts}
            isLoading={isLoading}
            onSelect={(product) => {
              console.log(
                "OrderForm - Product selected from dropdown:",
                product
              );
              handleProductSelect(product);
            }}
          />
        </div>

        {products && products.length > 0 && (
          <SelectedProducts
            products={products}
            onRemove={(productId) => {
              console.log("OrderForm - Product removed:", productId);
              removeProduct(productId);
            }}
            onUpdateCustomPrice={updateProductCustomPrice}
          />
        )}
      </div>
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Pass the next billing date to the createOrder function
    await createOrder(nextCheckinDate);
    if (onSuccess) onSuccess();
  };

  const handleGenerateOrder = async () => {
    if (!customer || !products || products.length === 0) {
      toast.error("Please fill in customer information and select products");
      return;
    }

    setIsGenerating(true);
    try {
      const formData = new FormData();

      // Customer and billing info
      formData.append("call_center_value", "true");
      formData.append("billingSameAsShipping", "YES");
      formData.append("email", customer.email);
      formData.append("first_name", customer.firstName);
      formData.append("last_name", customer.lastName);
      formData.append("phone", customer.phone);

      // Address info
      formData.append("address", customer.shippingAddress?.street || "");
      formData.append("city_name", customer.shippingAddress?.city || "");
      formData.append("state_name", customer.shippingAddress?.state || "");
      formData.append("zip_code", customer.shippingAddress?.zipCode || "");

      // Payment info
      formData.append("card_type", payment.cardType);
      formData.append("card_no", payment.cardNumber);
      formData.append("ex_month", payment.expiryDate.split("/")[0] || "");
      formData.append("ex_year", payment.expiryDate.split("/")[1] || "");
      formData.append("cvv_no", payment.cvv);
      formData.append("card_holder_name", payment.cardholderName);

      // Products info
      products.forEach((product) => {
        formData.append("product_id[]", product.product_id.toString());
        formData.append(
          "product_price[]",
          (product.custom_price || product.product_price).toString()
        );
        formData.append("original_price[]", product.product_price.toString());
        formData.append(
          "gateway_id[]",
          (productGateways[product.product_id]?.gateway_id || 1).toString()
        );
        formData.append(
          "billing_model_id[]",
          (productBillingModels[product.product_id]?.id || "3").toString()
        );
        formData.append(
          "promoCodes[]",
          productCoupons[product.product_id]?.code || "0"
        );
      });

      // Admin ID (you may need to get this from auth store or config)
      const adminId = useAuthStore.getState().getAdminId();

      formData.append("admin_id", adminId?.toString() || "");

      // If updating existing order, include checkout_link_id
      if (existingCheckoutLink && existingCheckoutLink.status === 0) {
        formData.append(
          "checkout_link_id",
          existingCheckoutLink.checkout_link_id.toString()
        );
        console.log(
          "Updating existing order with checkout_link_id:",
          existingCheckoutLink.checkout_link_id
        );
      }

      // Add next billing date if provided
      if (nextCheckinDate) {
        const formattedNextBillingDate = `${nextCheckinDate} 01:00:00`;
        formData.append("next_billing_date", formattedNextBillingDate);
        console.log("Adding next billing date:", formattedNextBillingDate);
      }

      const response = await axios.post(
        "https://panel.whitelabelmd.com/pharmazee/api/create_checkout_link",
        formData
      );

      if (response.data.status === 1) {
        toast.success(
          existingCheckoutLink
            ? "Order updated successfully!"
            : "Checkout link generated successfully!"
        );

        // Store and display the checkout link
        if (response.data.checkout_link) {
          setGeneratedCheckoutLink(response.data.checkout_link);
          setShowCheckoutLinkModal(true);
        }

        console.log("Checkout link response:", response.data);
      } else {
        toast.error(
          response.data.message || "Failed to generate checkout link"
        );
      }
    } catch (error) {
      console.error("Error generating checkout link:", error);
      toast.error("Failed to generate checkout link");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-8">
        {isLoadingCheckoutData && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
            <span className="ml-2 text-gray-600">
              Loading existing order data...
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <CustomerSection />
            <AddressSection />
            <OrderFormProductSection />

            {/* Payment Gateway, Billing Model and Coupon Selection for Each Product */}
            {products && products.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-lg font-medium text-gray-900">
                  Product Settings
                </h2>
                {products.map((product) => (
                  <div key={product.product_id} className="space-y-4">
                    <ProductPaymentSection product={product} />
                    <ProductBillingSection product={product} />
                    <ProductCouponSection product={product} />
                  </div>
                ))}
              </div>
            )}

            <ShippingMethodSection />
            <PaymentSection />
          </div>
          <div className="lg:col-span-1">
            <div className="sticky top-6">
              <OrderSummary />

              {/* Next Checkin Date Picker */}
              {/* <div className="bg-white shadow rounded-lg p-6 mt-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  Select next billing date
                </h3>
                <div>
                  <input
                    type="date"
                    value={nextCheckinDate}
                    onChange={(e) => setNextCheckinDate(e.target.value)}
                    className="w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Select date"
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    Optional: Select when the next billing should occur
                  </p>
                </div>
              </div> */}

              <div className="space-y-3 mt-6">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-base font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <div className="flex items-center">
                      <Loader2 className="animate-spin -ml-1 mr-2 h-5 w-5" />
                      Processing Order...
                    </div>
                  ) : (
                    <>
                      Place Order
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleGenerateOrder}
                  disabled={
                    isGenerating ||
                    !customer ||
                    !products ||
                    products.length === 0 ||
                    isLoadingCheckoutData
                  }
                  className="w-full flex items-center justify-center py-3 px-4 border border-gray-300 rounded-lg shadow-sm text-base font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
                >
                  {isGenerating ? (
                    <div className="flex items-center">
                      <Loader2 className="animate-spin -ml-1 mr-2 h-5 w-5" />
                      {existingCheckoutLink
                        ? "Updating Order..."
                        : "Generating Order..."}
                    </div>
                  ) : (
                    <>
                      Create Checkout Link
                      <ExternalLink className="ml-2 h-5 w-5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Checkout Link Modal */}
      {showCheckoutLinkModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">
                Checkout Link Generated
              </h2>
              <button
                onClick={() => setShowCheckoutLinkModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6">
              <div className="mb-4">
                <p className="text-sm text-gray-600 mb-2">
                  Your checkout link has been generated successfully. Share this
                  link with your customer:
                </p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <div className="flex items-center justify-between">
                  <a
                    href={generatedCheckoutLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 text-sm break-all"
                  >
                    {generatedCheckoutLink}
                  </a>
                  <button
                    onClick={() => copyToClipboard(generatedCheckoutLink)}
                    className="ml-2 p-2 text-gray-500 hover:text-gray-700 transition-colors"
                    title="Copy to clipboard"
                  >
                    {isCopied ? (
                      <Check className="h-4 w-4 text-green-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => copyToClipboard(generatedCheckoutLink)}
                  className="flex-1 flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Copy Link
                </button>
                <button
                  onClick={() => setShowCheckoutLinkModal(false)}
                  className="flex-1 flex items-center justify-center px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

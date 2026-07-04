import React, { useState, useMemo } from "react";
import { useOrderStore } from "../../store/orderStore";
import { CustomerSection } from "../../components/orders/CustomerSection";
import { AddressSection } from "../../components/orders/AddressSection";
import { ProductSection } from "../../components/orders/ProductSection";
import { ProductPaymentSection } from "../../components/orders/ProductPaymentSection";
import { ProductBillingSection } from "../../components/orders/ProductBillingSection";
import { ProductCouponSection } from "../../components/orders/ProductCouponSection";
import { ShippingMethodSection } from "../../components/orders/ShippingMethodSection";
import { PaymentSection } from "../../components/orders/PaymentSection";
import { OrderSummary } from "../../components/orders/OrderSummary";
import { OrderResponseDialog } from "../../components/ui/OrderResponseDialog";
import {
  ArrowRight,
  Loader2,
  ExternalLink,
  X,
  Copy,
  Check,
  RotateCcw,
} from "lucide-react";
import toast from "react-hot-toast";
import { OrderSourceSection } from "../../components/orders/OrderSourceSection";
import { useAuthStore } from "../../store";
import axios from "axios";
import { StripeCheckoutProvider, useStripeCheckout } from "../../contexts/stripeCheckoutContext";
import { validateOrder } from "../../lib/validations/orderValidation";

function NewOrderPageContent() {
  const {
    products = [], // Provide default empty array
    customer,
    payment,
    productGateways,
    productBillingModels,
    productCoupons,
    selectedShippingMethod,
    selectedShippingMethods,
    createOrder,
    isSubmitting,
    orderResponse,
    setOrderResponse,
    reset,
    stripeClientSecret,
    isLoadingStripeIntent,
  } = useOrderStore();

  const { confirmStripePayment, isStripeReady } = useStripeCheckout();

  // State for next checkin date
  const [nextCheckinDate, setNextCheckinDate] = useState<string>("");

  // State for reference fields
  const [refType, setRefType] = useState<string>("");
  const [refId, setRefId] = useState<string>("");

  // State for checkout link generation
  const [isGenerating, setIsGenerating] = useState(false);
  const [showCheckoutLinkModal, setShowCheckoutLinkModal] = useState(false);
  const [generatedCheckoutLink, setGeneratedCheckoutLink] = useState("");
  const [isCopied, setIsCopied] = useState(false);

  // Check if all products have shipping methods selected
  const hasAllShippingMethods = useMemo(() => {
    if (!products || products.length === 0) {
      return false;
    }

    // Check if each product has a shipping method selected
    return products.every((product) => {
      const campaignId = String(product.campaign_id || "default");
      // Check if there's a shipping method for this campaign or a fallback method
      return (
        selectedShippingMethods?.[campaignId] !== undefined ||
        selectedShippingMethod !== null
      );
    });
  }, [products, selectedShippingMethods, selectedShippingMethod]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationError = validateOrder(useOrderStore.getState());
    if (validationError) {
      toast.error(validationError);
      return;
    }

    try {
      if (payment.paymentType === "offline") {
        if (isLoadingStripeIntent || !stripeClientSecret) {
          toast.error("Stripe payment is still loading. Please wait.");
          return;
        }
        if (!isStripeReady) {
          toast.error("Stripe payment form is not ready yet.");
          return;
        }

        const stripeResult = await confirmStripePayment();
        if (!stripeResult.success) {
          toast.error(stripeResult.error || "Payment failed");
          return;
        }

        await createOrder(
          nextCheckinDate,
          refType,
          refId,
          stripeResult.paymentIntentId
        );
        return;
      }

      await createOrder(nextCheckinDate, refType, refId);
    } catch (error) {
      console.error("Place order error:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to create order"
      );
    }
  };

  const handleClear = () => {
    // Reset order store (this clears the persisted state)
    reset();
    // Clear localStorage cache for order store
    try {
      localStorage.removeItem("order-store");
    } catch (error) {
      console.error("Error clearing localStorage:", error);
    }
    // Clear local state
    setNextCheckinDate("");
    setRefType("");
    setRefId("");
    // Close any modals
    setShowCheckoutLinkModal(false);
    setGeneratedCheckoutLink("");
    setOrderResponse(null);
    toast.success("Form cleared successfully");
  };

  const handleGenerateOrder = async () => {
    if (!customer || !products || products.length === 0) {
      toast.error("Please fill in customer information and select products");
      return;
    }

    if (payment.paymentType !== "offline") {
      if (
        !payment.cardType ||
        !payment.cardholderName?.trim() ||
        !payment.cardNumber?.trim() ||
        !payment.expiryDate?.trim() ||
        !payment.cvv?.trim()
      ) {
        toast.error("Please complete card payment information");
        return;
      }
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
      formData.append("phone", customer.phone.replace(/\D/g, ""));

      // Add gender and date of birth if provided
      if (customer.gender) {
        formData.append("gender", customer.gender);
      }
      if (customer.dateOfBirth) {
        formData.append("date_of_birth", customer.dateOfBirth);
      }

      // Add reference fields
      if (refType) {
        formData.append("ref_type", refType);
      }
      if (refId) {
        formData.append("ref_id", refId);
      }

      // Address info
      formData.append("address", customer.shippingAddress?.street || "");
      formData.append("city_name", customer.shippingAddress?.city || "");
      formData.append("state_name", customer.shippingAddress?.state || "");
      formData.append("zip_code", customer.shippingAddress?.zipCode || "");

      // Payment info
      if (payment.paymentType === "offline") {
        formData.append("payment_type", "offline");
        if (payment.stripePaymentIntentId) {
          formData.append(
            "payment_token",
            payment.stripePaymentIntentId
          );
        }
      } else {
        formData.append("card_type", payment.cardType);
        formData.append("card_no", payment.cardNumber.replace(/\s/g, ""));
        formData.append("ex_month", payment.expiryDate.split("/")[0] || "");
        formData.append("ex_year", payment.expiryDate.split("/")[1] || "");
        formData.append("cvv_no", payment.cvv);
        formData.append("card_holder_name", payment.cardholderName);
      }

      // Track shipping methods for different campaigns
      let hasCampaign228 = false;
      let hasCampaign36 = false;
      let campaign228ShippingMethod: any = null;
      let campaign36ShippingMethod: any = null;

      // First pass: identify campaigns and get their shipping methods
      products.forEach((product) => {
        const campaignId = String(product.campaign_id || "default");
        const shippingMethod =
          selectedShippingMethods?.[campaignId] || selectedShippingMethod;

        if (campaignId === "228") {
          hasCampaign228 = true;
          if (shippingMethod) {
            campaign228ShippingMethod = shippingMethod;
          }
        } else if (campaignId === "36") {
          hasCampaign36 = true;
          if (shippingMethod) {
            campaign36ShippingMethod = shippingMethod;
          }
        }
      });

      // Calculate total shipping cost if both campaigns are present
      let totalShippingCost = 0;
      let shippingNames: string[] = [];

      // Add new_shipping_id, shipping_cost, shipping_code, and shipping_name for campaign 228 if present
      if (hasCampaign228 && campaign228ShippingMethod) {
        formData.append(
          "new_shipping_id",
          campaign228ShippingMethod.id.toString()
        );
        const cost228 = parseFloat(
          campaign228ShippingMethod.initial_amount || "0"
        );
        totalShippingCost += cost228;
        formData.append(
          "shipping_code",
          campaign228ShippingMethod.description || ""
        );
        formData.append(
          "new_shipping_cost",
          campaign228ShippingMethod.initial_amount || "0"
        );
        if (campaign228ShippingMethod.name) {
          shippingNames.push(campaign228ShippingMethod.name);
        }
      }

      // Add shipping_id, shipping_cost, and shipping_name for campaign 36 if present
      if (hasCampaign36 && campaign36ShippingMethod) {
        formData.append("shipping_id", campaign36ShippingMethod.id.toString());
        const cost36 = parseFloat(
          campaign36ShippingMethod.initial_amount || "0"
        );
        totalShippingCost += cost36;
        if (campaign36ShippingMethod.name) {
          shippingNames.push(campaign36ShippingMethod.name);
        }
      }

      // Add combined shipping_cost and shipping_name
      if (totalShippingCost > 0) {
        formData.append("shipping_cost", totalShippingCost.toString());
      }
      if (shippingNames.length > 0) {
        // Combine shipping names with comma separator if both campaigns are present
        formData.append("shipping_name", shippingNames.join(", "));
      }

      // Products info
      // If a product has quantity > 1, we need to add it multiple times to maintain API structure
      products.forEach((product) => {
        const quantity = product.quantity || 1;
        const price = product.custom_price || product.product_price;

        // Add the product multiple times based on quantity to maintain API structure
        for (let i = 0; i < quantity; i++) {
          formData.append(
            "product_id[]",
            product.uniq_id || product.product_id.toString()
          );
          formData.append("product_price[]", price.toString());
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
        }
      });

      // Admin ID
      const adminId = useAuthStore.getState().getAdminId();
      formData.append("admin_id", adminId?.toString() || "");

      // Add next billing date if provided
      if (nextCheckinDate) {
        const formattedNextBillingDate = `${nextCheckinDate} 00:00:00`;
        formData.append("next_billing_date", formattedNextBillingDate);
        console.log("Adding next billing date:", formattedNextBillingDate);
      }

      const response = await axios.post(
        "https://panel.whitelabelmd.com/pharmazee/api/create_checkout_link",
        formData
      );

      if (response.data.status === 1) {
        toast.success("Checkout link generated successfully!");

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
    <div className="w-full">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
          New Order
        </h1>
        <p className="mt-2 text-gray-600">
          Create a new order by filling out the information below
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
        {/* <ProductLineSelector /> */}
        {/* <OrderSourceSection /> */}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
          <div className="lg:col-span-2 space-y-6">
            <ProductSection />

            <CustomerSection />

            {/* Reference Information Section */}
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">
                Reference Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="ref_type"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Reference Type
                  </label>
                  <div className="flex items-center h-12 px-3 border border-gray-300 rounded-md bg-gray-50">
                    <input
                      type="checkbox"
                      id="ref_type"
                      checked={refType === "charm_ehr_ref_id"}
                      onChange={(e) =>
                        setRefType(e.target.checked ? "charm_ehr_ref_id" : "")
                      }
                      className="h-4 w-4 text-sm text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <label
                      htmlFor="ref_type"
                      className="ml-3 text-sm font-medium text-gray-700 cursor-pointer"
                    >
                      charm_ehr_ref_id
                    </label>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="ref_id"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Reference ID
                  </label>
                  <input
                    type="text"
                    id="ref_id"
                    value={refId}
                    onChange={(e) => setRefId(e.target.value)}
                    className="w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                    placeholder="Enter reference ID"
                  />
                </div>
              </div>
            </div>

            <AddressSection />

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
            <div className="lg:sticky lg:top-6 space-y-6">
              <OrderSummary />

              {/* Next Checkin Date Picker */}
              {/* <div className="bg-white shadow rounded-lg p-6">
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

              <div className="space-y-3">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-base font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 transition-colors"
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
                    !hasAllShippingMethods
                  }
                  className="w-full flex items-center justify-center py-3 px-4 border border-gray-300 rounded-lg shadow-sm text-base font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 transition-colors"
                >
                  {isGenerating ? (
                    <div className="flex items-center">
                      <Loader2 className="animate-spin -ml-1 mr-2 h-5 w-5" />
                      Generating Order...
                    </div>
                  ) : (
                    <>
                      Create Checkout Link
                      <ExternalLink className="ml-2 h-5 w-5" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleClear}
                  disabled={isSubmitting || isGenerating}
                  className="w-full flex items-center justify-center py-3 px-4 border border-red-300 rounded-lg shadow-sm text-base font-medium text-red-700 bg-white hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 transition-colors"
                >
                  <RotateCcw className="mr-2 h-5 w-5" />
                  Clear Form
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>

      {orderResponse && (
        <OrderResponseDialog
          orders={orderResponse.orders}
          errors={orderResponse.errors}
          message={orderResponse.message}
          onClose={() => setOrderResponse(null)}
        />
      )}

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
    </div>
  );
}

export function NewOrderPage() {
  return (
    <StripeCheckoutProvider>
      <NewOrderPageContent />
    </StripeCheckoutProvider>
  );
}

import React, { useEffect, useMemo } from "react";
import { PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { Loader2 } from "lucide-react";
import { useOrderStore } from "../../store/orderStore";
import { useStripeCheckout } from "../../contexts/stripeCheckoutContext";
import { formatCurrency } from "../../lib/utils";
import { calculateTotal } from "../../lib/utils/calculations";

function StripePaymentFields() {
  const stripe = useStripe();
  const elements = useElements();
  const clientSecret = useOrderStore((s) => s.stripeClientSecret);
  const { registerConfirmHandler } = useStripeCheckout();

  useEffect(() => {
    if (!stripe || !elements || !clientSecret) {
      registerConfirmHandler(null);
      return;
    }

    registerConfirmHandler(async () => {
      const { error: submitError } = await elements.submit();
      if (submitError) {
        return { success: false, error: submitError.message };
      }

      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        clientSecret,
        confirmParams: {
          return_url: window.location.href,
        },
        redirect: "if_required",
      });

      if (error) {
        return { success: false, error: error.message };
      }

      if (
        paymentIntent?.status === "succeeded" ||
        paymentIntent?.status === "processing"
      ) {
        return { success: true, paymentIntentId: paymentIntent.id };
      }

      return { success: false, error: "Payment was not completed" };
    });

    return () => registerConfirmHandler(null);
  }, [stripe, elements, clientSecret, registerConfirmHandler]);

  return <PaymentElement options={{ layout: "tabs" }} />;
}

export function StripeOfflinePayment() {
  const {
    customer,
    products = [],
    productCoupons = {},
    selectedShippingMethod,
    selectedShippingMethods,
    stripeClientSecret,
    isLoadingStripeIntent,
    stripeIntentError,
    initializeStripeIntent,
  } = useOrderStore();

  const totalDollars = calculateTotal(
    products,
    productCoupons,
    selectedShippingMethod,
    selectedShippingMethods
  );

  const intentKey = useMemo(
    () =>
      JSON.stringify({
        email: customer?.email?.trim() || "",
        total: totalDollars,
        productIds: products.map((p) => p.product_id).join(","),
      }),
    [customer?.email, totalDollars, products]
  );

  useEffect(() => {
    void initializeStripeIntent();
  }, [intentKey, initializeStripeIntent]);

  if (isLoadingStripeIntent && !stripeClientSecret) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-indigo-100 bg-indigo-50/40 px-4 py-3 text-sm text-indigo-700">
        <Loader2 className="h-4 w-4 animate-spin" />
        Preparing Stripe payment...
      </div>
    );
  }

  if (stripeIntentError && !stripeClientSecret) {
    return (
      <p className="text-sm text-red-600 rounded-md bg-red-50 border border-red-100 px-3 py-2">
        {stripeIntentError}
      </p>
    );
  }

  if (!stripeClientSecret) {
    return null;
  }

  return (
    <div className="space-y-3 rounded-lg border border-indigo-100 bg-indigo-50/40 p-4">
      <div>
        <h3 className="text-sm font-medium text-gray-900">Stripe payment</h3>
        <p className="text-xs text-gray-600 mt-1">
          Enter card details below, then click Place Order to pay and submit the
          order.
        </p>
      </div>
      <div className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700">
        Amount due:{" "}
        <span className="font-semibold text-gray-900">
          {formatCurrency(totalDollars)}
        </span>
      </div>
      <StripePaymentFields />
    </div>
  );
}

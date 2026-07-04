import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { Elements } from "@stripe/react-stripe-js";
import { useOrderStore } from "../store/orderStore";
import { getStripe } from "../lib/stripe";

export interface StripeConfirmResult {
  success: boolean;
  paymentIntentId?: string;
  error?: string;
}

type ConfirmHandler = (() => Promise<StripeConfirmResult>) | null;

interface StripeCheckoutContextValue {
  registerConfirmHandler: (handler: ConfirmHandler) => void;
  confirmStripePayment: () => Promise<StripeConfirmResult>;
  isStripeReady: boolean;
}

const StripeCheckoutContext = createContext<StripeCheckoutContextValue>({
  registerConfirmHandler: () => {},
  confirmStripePayment: async () => ({
    success: false,
    error: "Stripe is not initialized",
  }),
  isStripeReady: false,
});

export function StripeCheckoutProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const paymentType = useOrderStore((s) => s.payment.paymentType);
  const stripeClientSecret = useOrderStore((s) => s.stripeClientSecret);

  const confirmHandlerRef = useRef<ConfirmHandler>(null);
  const [isStripeReady, setIsStripeReady] = useState(false);

  const registerConfirmHandler = useCallback((handler: ConfirmHandler) => {
    confirmHandlerRef.current = handler;
    setIsStripeReady(!!handler);
  }, []);

  const confirmStripePayment = useCallback(async (): Promise<StripeConfirmResult> => {
    if (!confirmHandlerRef.current) {
      return {
        success: false,
        error: "Stripe payment form is not ready yet",
      };
    }

    try {
      return await confirmHandlerRef.current();
    } catch (error) {
      console.error("Stripe payment error:", error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Payment failed unexpectedly",
      };
    }
  }, []);

  const contextValue = useMemo(
    () => ({
      registerConfirmHandler,
      confirmStripePayment,
      isStripeReady,
    }),
    [registerConfirmHandler, confirmStripePayment, isStripeReady]
  );

  const content = (
    <StripeCheckoutContext.Provider value={contextValue}>
      {children}
    </StripeCheckoutContext.Provider>
  );

  if (paymentType === "offline" && stripeClientSecret) {
    return (
      <Elements
        stripe={getStripe()}
        options={{
          clientSecret: stripeClientSecret,
          appearance: { theme: "stripe" },
        }}
      >
        {content}
      </Elements>
    );
  }

  return content;
}

export function useStripeCheckout() {
  return useContext(StripeCheckoutContext);
}

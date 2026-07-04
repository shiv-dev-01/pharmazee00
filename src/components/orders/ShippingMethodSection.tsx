import React, { useEffect, useState, useMemo, useCallback } from "react";
import { useOrderStore } from "../../store/orderStore";
import { useProductLineStore } from "../../store/productLineStore";
import { shippingService } from "../../lib/api/services/shipping";
import type { ShippingMethod } from "../../lib/types";
import toast from "react-hot-toast";
import { ShippingMethodCard } from "./shipping/ShippingMethodCard";
import { LoadingState } from "./shipping/LoadingState";
import { EmptyState } from "./shipping/EmptyState";
import { Loader2 } from "lucide-react";

interface CampaignShippingMethods {
  campaignId: string;
  methods: ShippingMethod[];
  isLoading: boolean;
  error: string | null;
  hasLoaded: boolean; // Track if methods have been loaded (for campaign 228)
}

export function ShippingMethodSection() {
  const { selectedLine } = useProductLineStore();
  const {
    products,
    customer,
    selectedShippingMethods,
    setShippingMethodForCampaign,
  } = useOrderStore();

  // Group products by campaign_id
  const campaignGroups = useMemo(() => {
    const groups: Record<string, typeof products> = {};

    products.forEach((product) => {
      const campaignId = String(product.campaign_id || "default");
      if (!groups[campaignId]) {
        groups[campaignId] = [];
      }
      groups[campaignId].push(product);
    });

    return groups;
  }, [products]);

  // State for shipping methods per campaign
  const [campaignShippingMethods, setCampaignShippingMethods] = useState<
    Record<string, CampaignShippingMethods>
  >({});

  // Check if address is required for campaign 228
  const requiresAddress = useMemo(() => {
    return Object.keys(campaignGroups).some(
      (campaignId) => campaignId === "228"
    );
  }, [campaignGroups]);

  // Check if address is complete for campaign 228
  const hasCompleteAddress = useMemo(() => {
    if (!requiresAddress || !customer?.shippingAddress) {
      return false;
    }
    const address = customer.shippingAddress;
    const isComplete = !!(
      address.zipCode?.trim() &&
      address.state?.trim() &&
      address.city?.trim()
    );
    return isComplete;
  }, [requiresAddress, customer?.shippingAddress]);

  // Function to load shipping methods for a specific campaign
  const loadShippingMethodsForCampaign = useCallback(
    async (campaignId: string) => {
      // For campaign 228, require address fields
      if (campaignId === "228") {
        if (!hasCompleteAddress) {
          setCampaignShippingMethods((prev) => ({
            ...prev,
            [campaignId]: {
              campaignId,
              methods: [],
              isLoading: false,
              error: "Please complete shipping address to see shipping methods",
              hasLoaded: false,
            },
          }));
          return;
        }
      }

      // Set loading state - ensure campaign state exists
      setCampaignShippingMethods((prev) => ({
        ...prev,
        [campaignId]: {
          campaignId,
          methods: prev[campaignId]?.methods || [],
          isLoading: true,
          error: null,
          hasLoaded: prev[campaignId]?.hasLoaded || false,
        },
      }));

      try {
        const request: {
          campaign_id: string;
          toPostalCode?: string;
          toState?: string;
          toCity?: string;
        } = {
          campaign_id: campaignId,
        };

        // Add address fields for campaign 228
        if (campaignId === "228" && customer?.shippingAddress) {
          request.toPostalCode = customer.shippingAddress.zipCode;
          request.toState = customer.shippingAddress.state;
          request.toCity = customer.shippingAddress.city;
        }

        const response = await shippingService.getShippingMethods(request);

        if (response.status === 1) {
          // Handle both response formats
          const methods =
            response.matched_shipping_methods ||
            response.shipping_methods ||
            [];

          // Ensure methods are properly formatted
          const formattedMethods: ShippingMethod[] = methods.map(
            (method: any) => ({
              id: method.id,
              name: method.name,
              description: method.description || method.name,
              group_name: method.group_name || "",
              code: method.code || method.description || "",
              initial_amount: method.initial_amount || "0",
              subscription_amount: method.subscription_amount || "0",
              price: parseFloat(method.initial_amount || "0"),
            })
          );

          if (formattedMethods.length === 0) {
            toast.error("No shipping methods found for this address");
          } else {
            toast.success(
              `Found ${formattedMethods.length} shipping method(s)`
            );
          }

          setCampaignShippingMethods((prev) => ({
            ...prev,
            [campaignId]: {
              campaignId,
              methods: formattedMethods,
              isLoading: false,
              error: null,
              hasLoaded: true,
            },
          }));

          // Don't auto-select - let user choose manually
        } else {
          setCampaignShippingMethods((prev) => ({
            ...prev,
            [campaignId]: {
              campaignId,
              methods: [],
              isLoading: false,
              error: response.message || "Failed to load shipping methods",
              hasLoaded: false,
            },
          }));
        }
      } catch (error) {
        const errorMessage = error instanceof Error 
          ? error.message 
          : "Error loading shipping methods";
        
        setCampaignShippingMethods((prev) => ({
          ...prev,
          [campaignId]: {
            campaignId,
            methods: [],
            isLoading: false,
            error: errorMessage.includes("not found") || errorMessage.includes("No shipping")
              ? "No shipping methods available for this address. Please try a different address or contact support."
              : "Unable to load shipping methods. Please try again or contact support.",
            hasLoaded: false,
          },
        }));
        
        // Only show toast for actual errors, not for "not found" cases
        if (!errorMessage.includes("not found") && !errorMessage.includes("No shipping")) {
          toast.error(`Failed to load shipping methods for campaign ${campaignId}`);
        }
      }
    },
    [
      hasCompleteAddress,
      customer?.shippingAddress,
      setShippingMethodForCampaign,
    ]
  );

  // Clear shipping method states when products are removed
  useEffect(() => {
    const campaignIds = Object.keys(campaignGroups);
    const currentCampaignIds = new Set(campaignIds);
    
    // Clear shipping method states for campaigns that no longer have products
    setCampaignShippingMethods((prev) => {
      const updated: Record<string, CampaignShippingMethods> = {};
      Object.entries(prev).forEach(([campaignId, data]) => {
        if (currentCampaignIds.has(campaignId)) {
          updated[campaignId] = data;
        }
      });
      return updated;
    });
  }, [campaignGroups]);

  // Load shipping methods for non-228 campaigns automatically
  useEffect(() => {
    const loadShippingMethods = async () => {
      const campaignIds = Object.keys(campaignGroups);

      if (campaignIds.length === 0) {
        // No products, clear all shipping method states
        setCampaignShippingMethods({});
        return;
      }

      // Initialize states for all campaigns
      const initialStates: Record<string, CampaignShippingMethods> = {};
      campaignIds.forEach((campaignId) => {
        // Only auto-load for non-228 campaigns
        if (campaignId !== "228") {
          initialStates[campaignId] = {
            campaignId,
            methods: [],
            isLoading: true,
            error: null,
            hasLoaded: false,
          };
        } else {
          // For campaign 228, initialize but don't load
          initialStates[campaignId] = {
            campaignId,
            methods: [],
            isLoading: false,
            error: hasCompleteAddress
              ? null
              : "Please complete shipping address to see shipping methods",
            hasLoaded: false,
          };
        }
      });
      setCampaignShippingMethods(initialStates);

      // Load shipping methods for non-228 campaigns
      for (const campaignId of campaignIds) {
        if (campaignId !== "228") {
          await loadShippingMethodsForCampaign(campaignId);
        }
      }
    };

    loadShippingMethods();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaignGroups]);

  // Update campaign 228 state when address becomes complete
  useEffect(() => {
    const hasCampaign228 = Object.keys(campaignGroups).includes("228");

    if (!hasCampaign228) {
      return;
    }

    setCampaignShippingMethods((prev) => {
      const campaign228Data = prev["228"];

      // Only update if state exists and needs updating
      if (!campaign228Data) {
        return prev;
      }

      // If address is now complete but state still has error, clear the error
      if (
        hasCompleteAddress &&
        campaign228Data.error &&
        !campaign228Data.hasLoaded
      ) {
        return {
          ...prev,
          "228": {
            campaignId: "228",
            methods: [],
            isLoading: false,
            error: null,
            hasLoaded: false,
          },
        };
      }
      // If address is incomplete but state has no error, set the error
      else if (
        !hasCompleteAddress &&
        !campaign228Data.error &&
        !campaign228Data.hasLoaded
      ) {
        return {
          ...prev,
          "228": {
            campaignId: "228",
            methods: [],
            isLoading: false,
            error: "Please complete shipping address to see shipping methods",
            hasLoaded: false,
          },
        };
      }

      return prev;
    });
  }, [hasCompleteAddress, campaignGroups]);

  // If no products, show empty state
  if (products.length === 0) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4">
          Shipping Method
        </h2>
        <EmptyState />
      </div>
    );
  }

  const campaignIds = Object.keys(campaignGroups);

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <h2 className="text-lg font-medium text-gray-900 mb-4">
        Shipping Methods
      </h2>

      <div className="space-y-6">
        {campaignIds.map((campaignId) => {
          const campaignData = campaignShippingMethods[campaignId];
          const productsInCampaign = campaignGroups[campaignId];
          const selectedMethod = selectedShippingMethods[campaignId];
          const isCampaign228 = campaignId === "228";

          if (!campaignData) {
            return null;
          }

          // For campaign 228, show button if address is complete and methods haven't been loaded
          const showCheckButton =
            isCampaign228 &&
            hasCompleteAddress &&
            !campaignData.hasLoaded &&
            !campaignData.isLoading &&
            !campaignData.error;

          // Debug log for campaign 228 button visibility
          if (isCampaign228) {
            console.log("Campaign 228 button check:", {
              isCampaign228,
              hasCompleteAddress,
              hasLoaded: campaignData.hasLoaded,
              isLoading: campaignData.isLoading,
              error: campaignData.error,
              showCheckButton,
              address: customer?.shippingAddress,
            });
          }

          return (
            <div
              key={campaignId}
              className="border-t border-gray-200 pt-6 first:border-t-0 first:pt-0"
            >
              <div className="mb-4">
                <h3 className="text-md font-medium text-gray-700">
                  Campaign {campaignId} Shipping
                </h3>
                <p className="text-sm text-gray-500 mt-1">
                  {productsInCampaign.length} product
                  {productsInCampaign.length !== 1 ? "s" : ""} in this campaign
                </p>
              </div>

              {showCheckButton ? (
                <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <button
                    type="button"
                    onClick={() => loadShippingMethodsForCampaign(campaignId)}
                    className="w-full flex items-center justify-center px-4 py-3 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                  >
                    Find Shipping
                  </button>
                </div>
              ) : campaignData.isLoading ? (
                <LoadingState />
              ) : campaignData.error ? (
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm text-yellow-800">
                    {campaignData.error}
                  </p>
                </div>
              ) : campaignData.methods.length === 0 &&
                campaignData.hasLoaded ? (
                <EmptyState />
              ) : campaignData.methods.length > 0 ? (
                <div className="space-y-3">
                  {campaignData.methods.map((method) => (
                    <ShippingMethodCard
                      key={method.id}
                      method={method}
                      isSelected={selectedMethod?.id === method.id}
                      onSelect={(method) =>
                        setShippingMethodForCampaign(campaignId, method)
                      }
                      name={`shippingMethod_${campaignId}`}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

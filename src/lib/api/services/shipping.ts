import { baseService, type ApiResponse } from "./base";
import { API_ENDPOINTS } from "../endpoints";
import { useProductLineStore } from "../../../store/productLineStore";
import type { ShippingMethod } from "../../types";

interface ShippingMethodResponse extends ApiResponse {
  shipping_methods?: ShippingMethod[];
  matched_shipping_methods?: ShippingMethod[];
}

export interface ShippingMethodRequest {
  campaign_id: number | string;
  toPostalCode?: string;
  toState?: string;
  toCity?: string;
}

export const shippingService = {
  getShippingMethods: async (
    request: ShippingMethodRequest
  ): Promise<ShippingMethodResponse> => {
    const productLine = useProductLineStore.getState().selectedLine;
    const api = baseService.api.createInstance(productLine);

    try {
      const response = await api.post(API_ENDPOINTS.SHIPPING_METHODS, request);
      return response.data;
    } catch (error) {
      throw baseService.handleError(error, "Failed to fetch shipping methods");
    }
  },
};

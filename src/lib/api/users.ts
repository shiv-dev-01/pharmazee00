import { baseService } from "./services/base";
import type { UsersResponse, UserOrdersResponse } from "../types/user";
import type { ProductLine } from "../constants/productLines";

export interface UpdateSubscriptionOrderRequest {
  order_id: string;
  product_id: string;
  new_recurring_date: string;
  new_recurring_price: string;
}

export interface UpdateSubscriptionOrderResponse {
  status: number;
  message: string;
}

export const userService = {
  getAllUsers: async (productLine: ProductLine): Promise<UsersResponse> => {
    const api = baseService.api.createInstance(productLine);

    try {
      const response = await api.get("/get_all_customer");
      return response.data;
    } catch (error) {
      throw baseService.handleError(error, "Failed to fetch users");
    }
  },

  getUserOrders: async (
    productLine: ProductLine,
    email: string,
    page: number = 1,
    adminId: number = 6
  ): Promise<UserOrdersResponse> => {
    const api = baseService.api.createInstance(productLine);

    try {
      const response = await api.post("/get_user_orders", {
        page,
        email,
        admin_id: adminId,
      });
      return response.data;
    } catch (error) {
      throw baseService.handleError(error, "Failed to fetch user orders");
    }
  },

  updateSubscriptionOrder: async (
    productLine: ProductLine,
    data: UpdateSubscriptionOrderRequest
  ): Promise<UpdateSubscriptionOrderResponse> => {
    const api = baseService.api.createInstance(productLine);

    try {
      const response = await api.post("/subscription_order_update", data);
      return response.data;
    } catch (error) {
      throw baseService.handleError(
        error,
        "Failed to update subscription order"
      );
    }
  },
};

import axios from "axios";
import { baseService } from "./base";
import type { ProductLine } from "../../constants/productLines";
import type {
  OrderListResponse,
  OrderResponse,
  UserOrdersResponse,
} from "../../types/order";
import { useAuthStore } from "../../../store/authStore";

/** Temporary test host for create-order only (see orderService.createOrder). */
const CREATE_ORDER_URL =
  // "https://lightgoldenrodyellow-okapi-586794.hostingersite.com/pharmazee/api/add_user_check_product_agent_test";
  "https://panel.whitelabelmd.com/pharmazee/api/add_user_check_product_agent_test";

export const orderService = {
  getOrders: async (
    productLine: ProductLine,
    page: number = 1,
    orderId?: string,
  ): Promise<OrderListResponse> => {
    const api = baseService.api.createInstance(productLine);

    try {
      const response = await api.post("/get_all_orders", {
        page,
        ...(orderId && { order_id: orderId }),
      });
      return response.data;
    } catch (error) {
      throw baseService.handleError(error, "Failed to fetch orders");
    }
  },

  getOrdersEmail: async (
    productLine: ProductLine,
    page: number = 1,
    email?: string,
  ): Promise<UserOrdersResponse> => {
    const api = baseService.api.createInstance(productLine);

    try {
      const response = await api.post("/get_user_orders", {
        page,
        ...(email && { email: email }),
      });
      return response.data;
    } catch (error) {
      throw baseService.handleError(error, "Failed to fetch orders");
    }
  },

  createOrder: async (
    _productLine: ProductLine,
    formData: FormData,
  ): Promise<OrderResponse> => {
    try {
      const adminId = useAuthStore.getState().getAdminId();
      if (adminId && !formData.has("admin_id")) {
        formData.append("admin_id", adminId.toString());
      }

      const response = await axios.post(CREATE_ORDER_URL, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      return response.data;
    } catch (error) {
      throw baseService.handleError(error, "Failed to create order");
    }
  },
};

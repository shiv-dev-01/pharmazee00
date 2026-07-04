import axios from "axios";
import type { AgentsResponse } from "../types/agent";
import type { OrderListResponse } from "../types/order";

const AGENTS_API_BASE_URL = "https://panel.whitelabelmd.com/pharmazee/api";
// const AGENTS_API_BASE_URL = "https://lightgoldenrodyellow-okapi-586794.hostingersite.com/pharmazee/api";
const ORDERS_API_BASE_URL = "https://panel.whitelabelmd.com/pharmazee/api";

export const agentService = {
  getAllAgents: async (): Promise<AgentsResponse> => {
    try {
      const response = await axios.get(`${AGENTS_API_BASE_URL}/get_all_agent`);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(
          error.response?.data?.message || "Failed to fetch agents",
        );
      }
      throw new Error("Failed to fetch agents");
    }
  },

  getAgentOrders: async (
    agentId: number,
    page: number = 1,
    perPage?: number,
  ): Promise<OrderListResponse> => {
    try {
      const requestBody: { page: number; admin_id: number; per_page?: number } =
        {
          page,
          admin_id: agentId,
        };
      if (perPage !== undefined) {
        requestBody.per_page = perPage;
      }
      const response = await axios.post(
        `${ORDERS_API_BASE_URL}/get_all_orders`,
        requestBody,
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(
          error.response?.data?.message || "Failed to fetch agent orders",
        );
      }
      throw new Error("Failed to fetch agent orders");
    }
  },

  updateCommission: async (
    agentId: number,
    commission: number,
    commissionType: "percentage" | "dollar",
  ): Promise<{ status: number; message: string }> => {
    try {
      const response = await axios.post(
        `${AGENTS_API_BASE_URL}/edit_commission`,
        {
          id: agentId,
          commission: commission,
          commission_type: commissionType,
        },
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(
          error.response?.data?.message || "Failed to update commission",
        );
      }
      throw new Error("Failed to update commission");
    }
  },
};

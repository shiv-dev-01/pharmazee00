export interface Agent {
  id: number;
  email: string;
  name: string;
  created_at: string;
  commission?: number | string;
  commission_type?: "percentage" | "dollar";
}

export interface AgentsResponse {
  status: number;
  message: string;
  data: Agent[];
}

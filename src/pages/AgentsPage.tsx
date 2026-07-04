import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { agentService } from "../lib/api/agents";
import { useAuthStore } from "../store/authStore";
import type { Agent } from "../lib/types/agent";
import { toast } from "react-hot-toast";
import { Search, User as UserIcon, Mail, Calendar, ShoppingBag, Percent, DollarSign } from "lucide-react";
import { SetCommissionModal } from "../components/agents/SetCommissionModal";

export function AgentsPage() {
  const navigate = useNavigate();
  const getAdminId = useAuthStore((state) => state.getAdminId);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [isCommissionModalOpen, setIsCommissionModalOpen] = useState(false);

  const adminId = getAdminId();
  const isAdmin = adminId === 16;

  useEffect(() => {
    fetchAgents();
  }, []);

  const fetchAgents = async () => {
    try {
      setLoading(true);
      const response = await agentService.getAllAgents();
      if (response.status === 1) {
        setAgents(response.data);
      } else {
        toast.error(response.message || "Failed to load agents");
      }
    } catch (error) {
      toast.error("Failed to load agents");
      console.error("Error fetching agents:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredAgents = agents.filter(
    (agent) =>
      agent.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      agent.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="md:p-6 p-0">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Agents</h1>
        <p className="text-gray-600">View and manage agent information</p>
      </div>

      <div className="mb-6">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
          <input
            type="text"
            placeholder="Search agents by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>
      </div>

      {filteredAgents.length === 0 ? (
        <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-12">
          <div className="text-center">
            <UserIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">
              No agents found
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm
                ? "Try adjusting your search terms."
                : "No agents available."}
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Mobile Card View */}
          <div className="md:hidden space-y-3 md:px-4 pb-4">
            {filteredAgents.map((agent) => (
              <div
                key={agent.id}
                className="bg-white rounded-lg border border-gray-200 shadow-sm p-4"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center flex-1 min-w-0">
                    <div className="flex-shrink-0 h-10 w-10">
                      <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                        <UserIcon className="h-5 w-5 text-primary-600" />
                      </div>
                    </div>
                    <div className="ml-3 flex-1 min-w-0">
                      <div className="text-sm font-semibold text-gray-900 truncate">
                        {agent.name}
                      </div>
                      <div className="text-xs text-gray-500">ID: {agent.id}</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center text-sm text-gray-600">
                    <Mail className="h-4 w-4 mr-2 text-gray-400 flex-shrink-0" />
                    <span className="truncate">{agent.email}</span>
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <Calendar className="h-4 w-4 mr-2 text-gray-400 flex-shrink-0" />
                    <span>{formatDate(agent.created_at)}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    {agent.commission_type === "dollar" ? (
                      <DollarSign className="h-4 w-4 mr-2 text-gray-400 flex-shrink-0" />
                    ) : (
                      <Percent className="h-4 w-4 mr-2 text-gray-400 flex-shrink-0" />
                    )}
                    {agent.commission !== undefined && agent.commission !== null ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        {agent.commission_type === "dollar"
                          ? `$${agent.commission}`
                          : typeof agent.commission === 'string' 
                            ? (agent.commission.includes('%') ? agent.commission : `${agent.commission}%`)
                            : `${agent.commission}%`}
                      </span>
                    ) : (
                      <span className="text-gray-400 italic">Not set</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-3 border-t border-gray-200">
                  <button
                    onClick={() => navigate(`/agents/${agent.id}/orders`)}
                    className="w-full flex items-center justify-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
                  >
                    <ShoppingBag className="h-4 w-4 mr-2" />
                    View Orders
                  </button>
                  {isAdmin && (
                    <button
                      onClick={() => {
                        setSelectedAgent(agent);
                        setIsCommissionModalOpen(true);
                      }}
                      className="w-full flex items-center justify-center px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors text-sm font-medium shadow-sm"
                    >
                      <Percent className="h-4 w-4 mr-2" />
                      Set Commission
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block bg-white shadow-sm rounded-lg border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Agent
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Email
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Commission
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Created Date
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredAgents.map((agent, index) => (
                    <tr
                      key={agent.id}
                      className={`hover:bg-gray-50 transition-colors ${
                        index % 2 === 0 ? "bg-white" : "bg-gray-50/50"
                      }`}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10">
                            <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                              <UserIcon className="h-5 w-5 text-primary-600" />
                            </div>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {agent.name}
                            </div>
                            <div className="text-sm text-gray-500">ID: {agent.id}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center text-sm text-gray-900">
                          <Mail className="h-4 w-4 mr-2 text-gray-400" />
                          {agent.email}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {agent.commission !== undefined && agent.commission !== null ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            {agent.commission_type === "dollar" ? (
                              <>
                                <DollarSign className="h-3 w-3 mr-1" />
                                ${agent.commission}
                              </>
                            ) : (
                              <>
                                <Percent className="h-3 w-3 mr-1" />
                                {typeof agent.commission === 'string' 
                                  ? (agent.commission.includes('%') ? agent.commission : `${agent.commission}%`)
                                  : `${agent.commission}%`}
                              </>
                            )}
                          </span>
                        ) : (
                          <span className="text-sm text-gray-400 italic">Not set</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center text-sm text-gray-500">
                          <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                          {formatDate(agent.created_at)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => navigate(`/agents/${agent.id}/orders`)}
                            className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-colors"
                          >
                            <ShoppingBag className="h-3.5 w-3.5 mr-1.5" />
                            View Orders
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => {
                                setSelectedAgent(agent);
                                setIsCommissionModalOpen(true);
                              }}
                              className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-white bg-amber-600 hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 transition-colors"
                            >
                              <Percent className="h-3.5 w-3.5 mr-1.5" />
                              Set Commission
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Set Commission Modal */}
      <SetCommissionModal
        open={isCommissionModalOpen}
        onClose={() => {
          setIsCommissionModalOpen(false);
          setSelectedAgent(null);
        }}
        agent={selectedAgent}
        onSuccess={fetchAgents}
      />
    </div>
  );
}

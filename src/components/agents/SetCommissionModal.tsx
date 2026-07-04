import { useState, useEffect } from "react";
import { agentService } from "../../lib/api/agents";
import { toast } from "react-hot-toast";
import { Loader2, Percent, DollarSign } from "lucide-react";
import type { Agent } from "../../lib/types/agent";

interface SetCommissionModalProps {
  open: boolean;
  onClose: () => void;
  agent: Agent | null;
  onSuccess: () => void;
}

export function SetCommissionModal({
  open,
  onClose,
  agent,
  onSuccess,
}: SetCommissionModalProps) {
  const [commission, setCommission] = useState<string>("");
  const [commissionType, setCommissionType] = useState<"percentage" | "dollar">("percentage");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (agent && open) {
      // Set current commission value and type when modal opens
      setCommission(
        agent.commission !== undefined && agent.commission !== null
          ? String(agent.commission)
          : ""
      );
      setCommissionType(agent.commission_type || "percentage");
    }
  }, [agent, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agent) return;

    const commissionValue = parseFloat(commission);
    
    if (isNaN(commissionValue) || commissionValue < 0) {
      toast.error(`Please enter a valid commission ${commissionType === "percentage" ? "percentage (0-100)" : "amount (greater than 0)"}`);
      return;
    }

    if (commissionType === "percentage" && commissionValue > 100) {
      toast.error("Percentage commission cannot exceed 100%");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await agentService.updateCommission(
        agent.id,
        commissionValue,
        commissionType
      );
      if (response.status === 1) {
        toast.success(response.message || "Commission updated successfully");
        onSuccess();
        onClose();
      } else {
        toast.error(response.message || "Failed to update commission");
      }
    } catch (error) {
      toast.error("Failed to update commission");
      console.error("Error updating commission:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!open || !agent) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-md">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">
            Set Commission for {agent.name}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl font-bold focus:outline-none w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
            aria-label="Close"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4">
          <div className="mb-4">
            <label
              htmlFor="commissionType"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Commission Type
            </label>
            <div className="flex gap-2 mb-4">
              <button
                type="button"
                onClick={() => setCommissionType("percentage")}
                className={`flex-1 flex items-center justify-center px-4 py-2 rounded-lg border-2 transition-colors ${
                  commissionType === "percentage"
                    ? "border-primary-600 bg-primary-50 text-primary-700"
                    : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                <Percent className="h-4 w-4 mr-2" />
                Percentage (%)
              </button>
              <button
                type="button"
                onClick={() => setCommissionType("dollar")}
                className={`flex-1 flex items-center justify-center px-4 py-2 rounded-lg border-2 transition-colors ${
                  commissionType === "dollar"
                    ? "border-primary-600 bg-primary-50 text-primary-700"
                    : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                <DollarSign className="h-4 w-4 mr-2" />
                Fixed Amount ($)
              </button>
            </div>
          </div>

          <div className="mb-4">
            <label
              htmlFor="commission"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Commission {commissionType === "percentage" ? "Percentage (%)" : "Amount ($)"}
            </label>
            <div className="relative">
              {commissionType === "dollar" && (
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
              )}
              <input
                type="number"
                id="commission"
                min="0"
                max={commissionType === "percentage" ? "100" : undefined}
                step={commissionType === "percentage" ? "0.01" : "0.01"}
                value={commission}
                onChange={(e) => setCommission(e.target.value)}
                className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                  commissionType === "dollar" ? "pl-8" : ""
                }`}
                placeholder={
                  commissionType === "percentage"
                    ? "Enter commission percentage (0-100)"
                    : "Enter commission amount"
                }
                required
              />
              {commissionType === "percentage" && (
                <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500">%</span>
              )}
            </div>
            <p className="mt-1 text-sm text-gray-500">
              {commissionType === "percentage"
                ? "Enter a value between 0 and 100"
                : "Enter the fixed commission amount in dollars"}
            </p>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors font-medium"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium flex items-center gap-2"
              disabled={isSubmitting}
            >
              {isSubmitting && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              {isSubmitting ? "Updating..." : "Update Commission"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

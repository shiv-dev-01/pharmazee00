import React, { useEffect, useState } from "react";
import axios from "axios";
import { ChevronDown, ChevronUp, Info } from "lucide-react";
import Modal from "../components/ui/Modal";
import { OrderForm } from "../components/orders/OrderForm";

interface Intake {
  webhook_id: number;
  email: string;
  full_name: string;
  phone: string;
  form_id: string;
  submission_id: string;
  questionnaire: Record<string, string>;
  photo_ID?: string;
  takePhoto?: string;
}

interface ApiResponse {
  status: number;
  message: string;
  data: Intake[];
  per_page: number;
  total: number;
  last_page: number;
}

// const API_URL =
//   "https://panel.whitelabelmd.com/pharmazee/api/get_webhook_data";
const API_URL = "https://panel.whitelabelmd.com/pharmazee/api/get_webhook_data";

function renderQuestionnaire(questionnaire: Record<string, string>) {
  // Find all Qn/An pairs and render as Q&A
  const qas: { q: string; a: string }[] = [];
  for (let i = 1; ; i++) {
    const q = questionnaire[`Q${i}`];
    const a = questionnaire[`A${i}`];
    if (!q && !a) break;
    if (q || a) qas.push({ q: q || "", a: a || "" });
  }
  if (qas.length === 0)
    return <div className="text-gray-500">No questionnaire data.</div>;
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border border-primary-100 rounded-lg bg-white">
        <thead>
          <tr className="bg-primary-50">
            <th className="px-4 py-2 text-left text-xs font-bold text-primary-800 w-1/3 border-b border-primary-100">
              Question
            </th>
            <th className="px-4 py-2 text-left text-xs font-bold text-primary-800 border-b border-primary-100">
              Answer
            </th>
          </tr>
        </thead>
        <tbody>
          {qas.map((item, idx) => {
            // Extract only the main answer, remove 'Answer: ' and anything after '--- Options:'
            let answer = item.a.replace(/^Answer: /, "");
            const optionsIndex = answer.indexOf("--- Options:");
            if (optionsIndex !== -1) {
              answer = answer.substring(0, optionsIndex).trim();
            }
            return (
              <tr
                key={idx}
                className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}
              >
                <td className="px-4 py-2 align-top font-semibold text-primary-900 border-b border-gray-100">
                  {item.q}
                </td>
                <td className="px-4 py-2 align-top text-gray-800 border-b border-gray-100 whitespace-pre-wrap break-all">
                  {answer}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export const IntakesPage: React.FC = () => {
  const [intakes, setIntakes] = useState<Intake[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [prescribeIntake, setPrescribeIntake] = useState<Intake | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageModalTitle, setImageModalTitle] = useState<string>("");

  useEffect(() => {
    setLoading(true);
    setError(null);
    axios
      .get<ApiResponse>(`${API_URL}?page=${page}`)
      .then((res) => {
        setIntakes(res.data.data);
        setTotalPages(res.data.last_page);
      })
      .catch(() => {
        setError("Failed to fetch intakes");
      })
      .finally(() => setLoading(false));
  }, [page]);

  const handleExpand = (id: number) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const handleImageClick = (imageUrl: string, title: string) => {
    setSelectedImage(imageUrl);
    setImageModalTitle(title);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 text-primary-700">Intakes</h1>
      <div className="bg-white shadow rounded-lg p-4">
        {loading && <div>Loading...</div>}
        {error && <div className="text-red-500">{error}</div>}
        {!loading && !error && intakes.length === 0 && (
          <div className="text-gray-500">No intakes found.</div>
        )}
        {!loading && !error && intakes.length > 0 && (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">
                    #
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">
                    Full Name
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">
                    Email
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">
                    Phone
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">
                    Photo ID
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">
                    Customer Photo
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">
                    Form ID
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">
                    Submission ID
                  </th>
                  <th className="px-4 py-2"></th>
                  <th className="px-4 py-2"></th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {intakes.map((intake) => (
                  <React.Fragment key={intake.webhook_id}>
                    <tr
                      className={
                        expandedId === intake.webhook_id
                          ? "bg-primary-50 transition"
                          : "hover:bg-gray-50 transition"
                      }
                    >
                      <td className="px-4 py-2 font-mono text-xs text-gray-400">
                        {intake.webhook_id}
                      </td>
                      <td className="px-4 py-2 font-semibold text-gray-800">
                        {intake.full_name}
                      </td>
                      <td className="px-4 py-2 text-gray-600">
                        {intake.email}
                      </td>
                      <td className="px-4 py-2 text-gray-500">
                        {intake.phone}
                      </td>
                      <td className="px-4 py-2">
                        {intake.photo_ID ? (
                          <button
                            onClick={() =>
                              handleImageClick(intake.photo_ID!, "Photo ID")
                            }
                            className="group relative"
                          >
                            {/* <ImageIcon className="w-8 h-8 text-primary-600 hover:text-primary-800 transition-colors cursor-pointer" /> */}
                            <img
                              src={intake.photo_ID}
                              alt="Photo ID"
                              className="w-8 h-8 object-cover rounded-full"
                            />
                            <span className="absolute left-0 top-0 opacity-0 group-hover:opacity-100 bg-black text-white text-xs px-2 py-1 rounded whitespace-nowrap pointer-events-none transition-opacity">
                              Click to view
                            </span>
                          </button>
                        ) : (
                          <span className="text-gray-400 text-xs">-</span>
                        )}
                      </td>
                      <td className="px-4 py-2">
                        {intake.takePhoto ? (
                          <button
                            onClick={() =>
                              handleImageClick(
                                intake.takePhoto!,
                                "Customer Photo"
                              )
                            }
                            className="group relative"
                          >
                            <img
                              src={intake.takePhoto}
                              alt="Customer Photo"
                              className="w-8 h-8 object-cover rounded-full"
                            />
                            <span className="absolute left-0 top-0 opacity-0 group-hover:opacity-100 bg-black text-white text-xs px-2 py-1 rounded whitespace-nowrap pointer-events-none transition-opacity">
                              Click to view
                            </span>
                          </button>
                        ) : (
                          <span className="text-gray-400 text-xs">-</span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-xs text-gray-400">
                        {intake.form_id}
                      </td>
                      <td className="px-4 py-2 text-xs text-gray-400">
                        {intake.submission_id}
                      </td>
                      <td className="px-4 py-2 text-right">
                        <button
                          className="flex items-center gap-1 text-primary-600 hover:text-primary-800 font-medium text-sm px-3 py-1 rounded transition focus:outline-none border border-primary-100 bg-primary-50"
                          onClick={() => handleExpand(intake.webhook_id)}
                        >
                          {expandedId === intake.webhook_id ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                          {expandedId === intake.webhook_id ? "Hide" : "Show"}
                        </button>
                      </td>
                      <td className="px-4 py-2 text-right">
                        <button
                          className="flex items-center gap-1 text-green-700 hover:text-green-900 font-medium text-sm px-3 py-1 rounded transition focus:outline-none border border-green-200 bg-green-50"
                          onClick={() => setPrescribeIntake(intake)}
                        >
                          Prescribe
                        </button>
                      </td>
                    </tr>
                    {expandedId === intake.webhook_id && (
                      <tr>
                        <td
                          colSpan={10}
                          className="px-4 pb-4 pt-0 bg-primary-50"
                        >
                          <div className="bg-white border border-primary-100 rounded-lg shadow p-4 mt-2 text-sm overflow-x-auto animate-fade-in">
                            <div className="flex items-center mb-2 text-primary-700 font-semibold">
                              <Info className="w-4 h-4 mr-2" /> Questionnaire
                            </div>
                            {renderQuestionnaire(intake.questionnaire)}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {/* Pagination */}
        <div className="flex gap-2 items-center justify-center mt-6">
          <button
            className="px-4 py-2 border rounded bg-gray-100 hover:bg-gray-200 disabled:opacity-50"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            Previous
          </button>
          <span className="px-2 text-sm text-gray-700">
            Page {page} of {totalPages}
          </span>
          <button
            className="px-4 py-2 border rounded bg-gray-100 hover:bg-gray-200 disabled:opacity-50"
            onClick={() => setPage((p) => p + 1)}
            disabled={page >= totalPages}
          >
            Next
          </button>
        </div>
      </div>
      {/* Prescribe Modal */}
      <Modal
        open={!!prescribeIntake}
        onClose={() => setPrescribeIntake(null)}
        title="Create Order"
      >
        {prescribeIntake && (
          <OrderForm
            initialCustomer={{
              firstName: prescribeIntake.full_name.split(" ")[0] || "",
              lastName:
                prescribeIntake.full_name.split(" ").slice(1).join(" ") || "",
              email: prescribeIntake.email,
              phone: prescribeIntake.phone,
            }}
            onSuccess={() => setPrescribeIntake(null)}
          />
        )}
      </Modal>

      {/* Image Modal */}
      <Modal
        open={!!selectedImage}
        onClose={() => setSelectedImage(null)}
        title={imageModalTitle}
      >
        {selectedImage && (
          <div className="flex items-center justify-center">
            <img
              src={selectedImage}
              alt={imageModalTitle}
              className="max-w-full max-h-[80vh] object-contain rounded-lg"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect fill='%23ddd' width='100' height='100'/%3E%3Ctext fill='%23999' font-family='sans-serif' font-size='14' dy='50%25' x='50%25' y='50%25' text-anchor='middle'%3EImage not found%3C/text%3E%3C/svg%3E";
              }}
            />
          </div>
        )}
      </Modal>
    </div>
  );
};

export default IntakesPage;

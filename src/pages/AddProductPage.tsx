import React, { useState } from "react";
import axios from "axios";
import { Save, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

interface ProductFormData {
  product_name: string;
  product_description: string;
  product_price: string;
  sku: string;
}

const API_URL = "https://panel.whitelabelmd.com/pharmazee/api/product_create";

export const AddProductPage: React.FC = () => {
  const [formData, setFormData] = useState<ProductFormData>({
    product_name: "",
    product_description: "",
    product_price: "",
    sku: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    // For SKU field, convert to uppercase and only allow letters, numbers, and hyphens
    if (name === "sku") {
      const upperCaseValue = value.toUpperCase().replace(/[^A-Z0-9-]/g, "");
      setFormData((prev) => ({
        ...prev,
        [name]: upperCaseValue,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const validateForm = (): string | null => {
    if (!formData.product_name.trim()) {
      return "Product Name is required";
    }
    if (!formData.product_description.trim()) {
      return "Product Description is required";
    }
    if (!formData.product_price.trim()) {
      return "Product Price is required";
    }
    if (
      isNaN(Number(formData.product_price)) ||
      Number(formData.product_price) <= 0
    ) {
      return "Product Price must be a valid positive number";
    }
    if (!formData.sku.trim()) {
      return "SKU is required";
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationError = validateForm();
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await axios.post(API_URL, {
        product_name: formData.product_name.trim(),
        product_description: formData.product_description.trim(),
        product_price: parseFloat(formData.product_price),
        sku: formData.sku.trim(),
      });

      if (response.data.status === 1) {
        toast.success("Product created successfully!");
        // Reset form after successful creation
        setFormData({
          product_name: "",
          product_description: "",
          product_price: "",
          sku: "",
        });
      } else {
        toast.error(response.data.message || "Failed to create product");
      }
    } catch (error: any) {
      console.error("Error creating product:", error);
      const errorMessage =
        error.response?.data?.message || "Failed to create product";
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
          Add Product
        </h1>
        <p className="mt-2 text-gray-600">
          Create a new product by filling out the information below
        </p>
      </div>

      <div className="max-w-full">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-white shadow rounded-lg p-6">
            <div className="space-y-6">
              {/* Product Name */}
              <div>
                <label
                  htmlFor="product_name"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Product Name *
                </label>
                <input
                  type="text"
                  id="product_name"
                  name="product_name"
                  value={formData.product_name}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Enter product name"
                  required
                />
              </div>

              {/* Product Description */}
              <div>
                <label
                  htmlFor="product_description"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Product Description *
                </label>
                <textarea
                  id="product_description"
                  name="product_description"
                  value={formData.product_description}
                  onChange={handleInputChange}
                  rows={4}
                  className="w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Enter product description"
                  required
                />
              </div>

              {/* Product Price */}
              <div>
                <label
                  htmlFor="product_price"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Product Price *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <span className="text-gray-500 sm:text-sm">$</span>
                  </div>
                  <input
                    type="number"
                    id="product_price"
                    name="product_price"
                    value={formData.product_price}
                    onChange={handleInputChange}
                    step="0.01"
                    min="0"
                    className="w-full border border-gray-300 rounded-md shadow-sm py-2 pl-8 pr-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>

              {/* SKU */}
              <div>
                <label
                  htmlFor="sku"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  SKU *
                </label>
                <input
                  type="text"
                  id="sku"
                  name="sku"
                  value={formData.sku}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 uppercase"
                  placeholder="ENTER SKU (UPPERCASE ONLY)"
                  required
                />
                <p className="text-sm text-gray-500 mt-1">
                  Only uppercase letters, numbers, and hyphens are allowed
                </p>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center justify-center py-3 px-6 border border-transparent rounded-lg shadow-sm text-base font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 transition-colors"
            >
              {isSubmitting ? (
                <div className="flex items-center">
                  <Loader2 className="animate-spin -ml-1 mr-2 h-5 w-5" />
                  Creating Product...
                </div>
              ) : (
                <>
                  <Save className="mr-2 h-5 w-5" />
                  Create Product
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddProductPage;

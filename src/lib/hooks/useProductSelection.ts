import { useState } from "react";
import { useOrderStore } from "../../store/orderStore";
import type { Product } from "../../lib/api/services/products";

export function useProductSelection() {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const { addProduct } = useOrderStore();

  const handleProductSelect = (product: Product) => {
    addProduct({
      ...product,
      quantity: 1,
    });
    setIsOpen(false);
    setSearchTerm("");
  };

  return {
    isOpen,
    setIsOpen,
    searchTerm,
    setSearchTerm,
    handleProductSelect,
  };
}

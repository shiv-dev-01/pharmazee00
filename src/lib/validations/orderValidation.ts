import type { OrderState } from "../../store/orderStore/types";
import { validatePhoneNumber } from "../utils/validation";
import type { Product } from "../types";

export function validateOrder(state: OrderState): string | null {
  const {
    customer,
    products,
    payment,
    productGateways,
    selectedShippingMethod,
  } = state;

  // Customer validation
  if (!customer?.firstName?.trim()) return "Customer first name is required";
  if (!customer?.lastName?.trim()) return "Customer last name is required";
  if (!customer?.email?.trim()) return "Customer email is required";
  if (!customer?.phone?.trim()) return "Customer phone number is required";
  if (!validatePhoneNumber(customer.phone))
    return "Invalid customer phone number";

  // Shipping address validation
  // if (!customer?.shippingAddress?.firstName?.trim()) return 'Shipping first name is required';
  // if (!customer?.shippingAddress?.lastName?.trim()) return 'Shipping last name is required';
  if (!customer?.shippingAddress?.street?.trim())
    return "Shipping street address is required";
  if (!customer?.shippingAddress?.city?.trim())
    return "Shipping city is required";
  if (!customer?.shippingAddress?.state?.trim())
    return "Shipping state is required";
  if (!customer?.shippingAddress?.zipCode?.trim())
    return "Shipping ZIP code is required";
  // if (!customer?.shippingAddress?.email?.trim()) return 'Shipping email is required';
  // if (!customer?.shippingAddress?.phone?.trim()) return 'Shipping phone is required';
  // if (!validatePhoneNumber(customer.shippingAddress.phone)) return 'Invalid shipping phone number';

  // Product validation
  if (!products.length) return "Please select at least one product";

  // Payment gateway validation for each product
  for (const product of products) {
    if (!productGateways[product.product_id]) {
      return `Please select a payment gateway for ${product.product_name}`;
    }
  }

  // Payment validation (card only)
  if (payment?.paymentType !== "offline") {
    if (!payment?.cardType?.trim()) return "Card type is required";
    if (!payment?.cardholderName?.trim()) return "Cardholder name is required";
    if (!payment?.cardNumber?.trim()) return "Card number is required";
    if (!payment?.expiryDate?.trim()) return "Card expiry date is required";
    if (!payment?.cvv?.trim()) return "CVV is required";
  }

  // Shipping method validation - check that all campaigns have shipping methods selected
  const campaignGroups: Record<string, Product[]> = {};
  products.forEach((product: Product) => {
    const campaignId = String(product.campaign_id || "default");
    if (!campaignGroups[campaignId]) {
      campaignGroups[campaignId] = [];
    }
    campaignGroups[campaignId].push(product);
  });

  // Check if shipping methods are selected for all campaigns
  const campaignIds = Object.keys(campaignGroups);
  for (const campaignId of campaignIds) {
    const shippingMethod =
      state.selectedShippingMethods?.[campaignId] || selectedShippingMethod;
    if (!shippingMethod) {
      // Provide a more user-friendly error message
      if (campaignId === "228") {
        return "Please complete the shipping address and select a shipping method for campaign 228";
      }
      return `Please select a shipping method for the products in campaign ${campaignId}`;
    }
  }

  return null;
}

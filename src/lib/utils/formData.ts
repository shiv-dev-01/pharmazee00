import type {
  Customer,
  Payment,
  Product,
  ShippingMethod,
  BillingModel,
  Gateway,
} from "../types";

export function createOrderFormData({
  customer,
  payment,
  products,
  productGateways,
  productBillingModels,
  productCoupons,
  selectedShippingMethod,
  selectedShippingMethods,
  useSameAddress,
  isCallCenter,
  nextBillingDate,
  refType,
  refId,
}: {
  customer: Customer | null;
  payment: Payment;
  products: Product[];
  productGateways: Record<number, Gateway>;
  productBillingModels: Record<number, BillingModel>;
  productCoupons: Record<number, any>;
  selectedShippingMethod: ShippingMethod | null;
  selectedShippingMethods?: Record<string, ShippingMethod>;
  useSameAddress: boolean;
  isCallCenter: boolean;
  nextBillingDate?: string;
  refType?: string;
  refId?: string;
}) {
  const formData = new FormData();

  // Add call center value
  formData.append("call_center_value", "true");

  // Add billing same as shipping flag
  formData.append("billingSameAsShipping", useSameAddress ? "YES" : "NO");

  // Add customer information
  if (customer) {
    // Shipping information
    formData.append("email", customer.email);
    formData.append("first_name", customer.firstName);
    formData.append("last_name", customer.lastName);
    formData.append("phone", customer.phone.replace(/\D/g, ""));
    formData.append("address", customer.shippingAddress.street);
    formData.append("city_name", customer.shippingAddress.city);
    formData.append("state_name", customer.shippingAddress.state);
    formData.append("zip_code", customer.shippingAddress.zipCode);

    // Add gender and date of birth if provided
    if (customer.gender) {
      formData.append("gender", customer.gender);
    }
    if (customer.dateOfBirth) {
      formData.append("date_of_birth", customer.dateOfBirth);
    }

    // Add reference fields
    if (refType) {
      formData.append("ref_type", refType);
    }
    if (refId) {
      formData.append("ref_id", refId);
    }

    // Add billing information only if different from shipping
    if (!useSameAddress) {
      formData.append("billing_first_name", customer.billingAddress.firstName);
      formData.append("billing_last_name", customer.billingAddress.lastName);
      formData.append("billing_email", customer.billingAddress.email || "");
      formData.append(
        "billing_phone",
        (customer.billingAddress.phone || "").replace(/\D/g, ""),
      );
      formData.append("billing_address", customer.billingAddress.street);
      formData.append("billing_city", customer.billingAddress.city);
      formData.append("billing_state", customer.billingAddress.state);
      formData.append("billing_zip_code", customer.billingAddress.zipCode);
    }
  }

  // Add payment information
  if (payment.paymentType === "offline") {
    formData.append("payment_type", "offline");
    if (payment.stripePaymentIntentId) {
      formData.append("payment_token", payment.stripePaymentIntentId);
    }
  } else {
    formData.append("card_type", payment.cardType);
    formData.append("card_no", payment.cardNumber.replace(/\s/g, ""));
    formData.append("ex_month", payment.expiryDate.split("/")[0] || "");
    formData.append("ex_year", payment.expiryDate.split("/")[1] || "");
    formData.append("cvv_no", payment.cvv);
    formData.append("card_holder_name", payment.cardholderName);
  }

  // Track shipping methods for different campaigns
  let hasCampaign228 = false;
  let campaign228ShippingMethod: ShippingMethod | null = null;
  let campaign36ShippingId: string | null = null;

  // First pass: identify campaigns and get their shipping methods
  products.forEach((product) => {
    const campaignId = String(product.campaign_id || "default");
    let shippingMethod: ShippingMethod | null = null;

    if (selectedShippingMethods?.[campaignId]) {
      shippingMethod = selectedShippingMethods[campaignId];
    } else if (selectedShippingMethod) {
      shippingMethod = selectedShippingMethod;
    }

    if (campaignId === "228") {
      hasCampaign228 = true;
      if (shippingMethod) {
        campaign228ShippingMethod = shippingMethod;
      }
    } else if (
      (campaignId === "36" || campaignId === "256") &&
      shippingMethod
    ) {
      // Campaigns 36 and 256 expect shipping_id on the create-order API
      campaign36ShippingId = shippingMethod.id.toString();
    }
  });

  // Add new_shipping_id, shipping_cost, and shipping_code for campaign 228 if present
  if (hasCampaign228 && campaign228ShippingMethod !== null) {
    const shipping: ShippingMethod = campaign228ShippingMethod;
    formData.append("new_shipping_id", shipping.id.toString());
    formData.append("shipping_cost", shipping.initial_amount || "0");
    formData.append("shipping_code", shipping.description || "");
  }

  // Add shipping_id for campaigns 36 / 256 if present (single value, not array)
  if (campaign36ShippingId) {
    formData.append("shipping_id", campaign36ShippingId);
  }

  // Add products, gateways, billing models, coupons, and quantities
  products.forEach((product) => {
    const productId = product.product_id.toString();
    const quantity = product.quantity || 1;
    const gateway = productGateways[product.product_id];
    const billingModel = productBillingModels[product.product_id];
    const couponInfo = productCoupons[product.product_id];
    const price = product.custom_price ?? product.product_price;

    // Append once per product with its quantity
    formData.append("product_id[]", product.uniq_id || productId);
    formData.append("product_price[]", price.toString());
    formData.append("original_price[]", product.product_price.toString());
    formData.append("gateway_id[]", gateway?.gateway_id.toString() || "");
    formData.append("billing_model_id[]", billingModel?.id || "");
    formData.append(
      "promoCodes[]",
      couponInfo?.isValid ? couponInfo.code : "0",
    );
    formData.append("qty[]", quantity.toString());
  });

  // Add next billing date if provided
  if (nextBillingDate) {
    const formattedNextBillingDate = `${nextBillingDate} 00:00:00`;
    formData.append("next_billing_date", formattedNextBillingDate);
    console.log(
      "Adding next billing date to form data:",
      formattedNextBillingDate,
    );
  }

  // Log form data for debugging
  const formDataObj: Record<string, any> = {};
  formData.forEach((value, key) => {
    formDataObj[key] = value;
  });
  console.log("Form Data:", formDataObj);

  return formData;
}

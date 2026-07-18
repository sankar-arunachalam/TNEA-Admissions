import { createHmac } from "crypto";
import type {
  PaymentGateway,
  CreateOrderInput,
  CreateOrderResult,
  VerifyInput,
} from "./index";

// Razorpay adapter. Wire this up for production by setting PAYMENT_GATEWAY=razorpay
// and providing RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET. The Orders API is called
// server-side; the client opens Checkout with the returned order id.
//
// Docs: https://razorpay.com/docs/payments/server-integration/nodejs/
export const razorpayGateway: PaymentGateway = {
  name: "razorpay",

  async createOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      throw new Error("Razorpay keys not configured (RAZORPAY_KEY_ID/SECRET).");
    }

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: input.amount * 100, // paise
        currency: "INR",
        receipt: input.reference,
        notes: { phone: input.customerPhone, name: input.customerName ?? "" },
      }),
    });
    if (!res.ok) {
      throw new Error(`Razorpay order failed: ${res.status} ${await res.text()}`);
    }
    const order = (await res.json()) as { id: string; amount: number };
    return {
      gateway: "razorpay",
      orderId: order.id,
      amount: input.amount,
      clientParams: {
        gateway: "razorpay",
        key: keyId,
        orderId: order.id,
        amount: order.amount,
        currency: "INR",
        name: "ValarHub",
        prefill: { contact: input.customerPhone, name: input.customerName ?? "" },
      },
    };
  },

  async verifyPayment(input: VerifyInput): Promise<boolean> {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret || !input.signature) return false;
    // Razorpay signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret)
    const expected = createHmac("sha256", keySecret)
      .update(`${input.orderId}|${input.paymentId}`)
      .digest("hex");
    return expected === input.signature;
  },
};

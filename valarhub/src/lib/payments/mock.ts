import { createHmac, randomBytes } from "crypto";
import type {
  PaymentGateway,
  CreateOrderInput,
  CreateOrderResult,
  VerifyInput,
} from "./index";

// Mock gateway for local/dev. Simulates a real order + signature flow so the UI
// and server verification code paths match what Razorpay would use.
function mockSecret() {
  return process.env.SESSION_SECRET ?? "mock-secret";
}

export const mockGateway: PaymentGateway = {
  name: "mock",

  async createOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
    const orderId = `order_mock_${randomBytes(8).toString("hex")}`;
    return {
      gateway: "mock",
      orderId,
      amount: input.amount,
      clientParams: {
        gateway: "mock",
        orderId,
        amount: input.amount,
        reference: input.reference,
        // The mock "SDK" (client) will echo a paymentId and signature back.
      },
    };
  },

  async verifyPayment(input: VerifyInput): Promise<boolean> {
    if (!input.signature) return false;
    const expected = createHmac("sha256", mockSecret())
      .update(`${input.orderId}|${input.paymentId}`)
      .digest("hex");
    return expected === input.signature;
  },
};

// Client-side helper used by the mock checkout to produce a valid signature.
// In a real gateway this is done server-side by the provider, never on the client.
export function mockSignature(orderId: string, paymentId: string): string {
  return createHmac("sha256", mockSecret())
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
}

import { PAYMENT_GATEWAY } from "../config";
import { mockGateway } from "./mock";
import { razorpayGateway } from "./razorpay";

export type CreateOrderInput = {
  amount: number; // in INR (major units)
  reference: string; // our booking reference
  customerPhone: string;
  customerName?: string;
};

export type CreateOrderResult = {
  gateway: string;
  orderId: string;
  amount: number;
  // Data the client SDK needs to open the payment sheet.
  clientParams: Record<string, unknown>;
};

export type VerifyInput = {
  orderId: string;
  paymentId: string;
  signature?: string;
};

export interface PaymentGateway {
  name: string;
  createOrder(input: CreateOrderInput): Promise<CreateOrderResult>;
  verifyPayment(input: VerifyInput): Promise<boolean>;
}

// Factory: pick the configured gateway. Add new providers here.
export function getGateway(): PaymentGateway {
  switch (PAYMENT_GATEWAY) {
    case "razorpay":
      return razorpayGateway;
    case "mock":
    default:
      return mockGateway;
  }
}

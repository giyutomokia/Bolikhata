
import { describe, it, expect } from "vitest";
import {
  normalizeCustomerName,
  parseTransaction,
} from "../lib/parser";

describe("transaction parser", () => {
  it("parses a Hinglish credit", () => {
    const result = parseTransaction(
      "Ramesh ko 500 rupaye udhaar"
    );

    expect(result.type).toBe("credit");
    expect(result.amount).toBe(500);
    expect(result.customer).toBe("Ramesh");
  });

  it("parses a payment", () => {
    const result = parseTransaction("Ramesh paid 200");

    expect(result.type).toBe("payment");
    expect(result.amount).toBe(200);
    expect(result.customer).toBe("Ramesh");
  });

  it("recognizes a balance query", () => {
    const result = parseTransaction("Ramesh ka balance");

    expect(result.type).toBe("balance");
    expect(result.customer).toBe("Ramesh");
  });

  it("recognizes multiple names in a balance query", () => {
    const result = parseTransaction(
      "tell me the balance of Ramesh and Lasya"
    );

    expect(result.type).toBe("balance");
    expect(result.customers).toEqual(["Ramesh", "Lasya"]);
  });

  it("does not auto-confirm ambiguous input", () => {
    const result = parseTransaction("Ramesh 500");

    expect(result.type).toBe("unknown");
    expect(result.needsConfirmation).toBe(true);
  });

  it.each([
    "add Ramesh 500",
    "Ramesh add 500",
    "add 500 to Ramesh",
    "can you add 500 to Ramesh",
    "please add 500 for Ramesh",
  ])("recognizes a credit command: %s", (input) => {
    const result = parseTransaction(input);

    expect(result.type).toBe("credit");
    expect(result.amount).toBe(500);
    expect(result.customer).toBe("Ramesh");
  });

  it("recognizes Telugu Ramesh credit", () => {
    const result = parseTransaction(
      "రమేష్ కు 500 రూపాయలు బాకీ పెట్టు"
    );

    expect(result.type).toBe("credit");
    expect(result.amount).toBe(500);
    expect(result.customer).toBe("Ramesh");
  });

  it("recognizes a Telugu balance question", () => {
    const result = parseTransaction(
      "రమేష్ బాలన్స్ ఎంత?"
    );

    expect(result.type).toBe("balance");
    expect(result.customer).toBe("Ramesh");
  });

  it("normalizes command words around customer names", () => {
    expect(normalizeCustomerName("Ramesh add")).toBe("Ramesh");
    expect(normalizeCustomerName("add to Ramesh")).toBe("Ramesh");
    expect(normalizeCustomerName("can you Ramesh")).toBe("Ramesh");
  });

  it("maps Telugu name aliases to the English customer", () => {
    expect(normalizeCustomerName("రమేష్")).toBe("Ramesh");
    expect(normalizeCustomerName("రమేశ్")).toBe("Ramesh");
  });
});

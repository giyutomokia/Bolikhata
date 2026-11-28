
import { describe, it, expect } from "vitest";
import {
  addCustomer,
  addEntry,
  customerBalance,
  EMPTY_LEDGER,
  findDuplicateCustomer,
  normalizeLedgerCustomers,
} from "../lib/ledger";

describe("ledger", () => {
  it("adds a customer", () => {
    const result = addCustomer(EMPTY_LEDGER, "Ramesh");

    expect(result.customer.name).toBe("Ramesh");
    expect(result.duplicate).toBe(false);
    expect(result.ledger.customers).toHaveLength(1);
  });

  it("reuses an existing customer", () => {
    const first = addCustomer(EMPTY_LEDGER, "Ramesh");
    const second = addCustomer(first.ledger, "Ramesh");

    expect(second.duplicate).toBe(true);
    expect(second.customer.id).toBe(first.customer.id);
    expect(second.ledger.customers).toHaveLength(1);
  });

  it("adds a credit and calculates the balance", () => {
    const customerResult = addCustomer(
      EMPTY_LEDGER,
      "Ramesh"
    );

    const ledger = addEntry(customerResult.ledger, {
      customer: customerResult.customer.id,
      amount: 500,
      type: "credit",
      note: "Test credit",
    });

    expect(
      customerBalance(ledger, customerResult.customer.id)
    ).toBe(500);
  });

  it("finds a Telugu alias as an existing English customer", () => {
    const first = addCustomer(EMPTY_LEDGER, "Ramesh");

    const duplicate = findDuplicateCustomer(
      first.ledger,
      "రమేష్"
    );

    expect(duplicate?.id).toBe(first.customer.id);
  });

  it("merges duplicate profiles and preserves their transactions", () => {
    const oldLedger = {
      customers: [
        { id: "customer-1", name: "Ramesh" },
        { id: "customer-2", name: "Ramesh add" },
        { id: "customer-3", name: "add to Ramesh" },
        { id: "customer-4", name: "రమేష్" },
      ],
      entries: [
        {
          id: "entry-1",
          customer: "customer-1",
          amount: 200,
          type: "credit" as const,
          note: "First credit",
          createdAt: "2026-01-01T10:00:00.000Z",
        },
        {
          id: "entry-2",
          customer: "customer-2",
          amount: 300,
          type: "credit" as const,
          note: "Second credit",
          createdAt: "2026-01-02T10:00:00.000Z",
        },
        {
          id: "entry-3",
          customer: "customer-3",
          amount: 100,
          type: "payment" as const,
          note: "Payment",
          createdAt: "2026-01-03T10:00:00.000Z",
        },
        {
          id: "entry-4",
          customer: "customer-4",
          amount: 50,
          type: "credit" as const,
          note: "Telugu credit",
          createdAt: "2026-01-04T10:00:00.000Z",
        },
      ],
    };

    const merged = normalizeLedgerCustomers(oldLedger);

    expect(merged.customers).toHaveLength(1);
    expect(merged.customers[0].name).toBe("Ramesh");
    expect(merged.entries).toHaveLength(4);

    expect(
      merged.entries.every(
        (entry) => entry.customer === "customer-1"
      )
    ).toBe(true);

    expect(
      customerBalance(merged, "customer-1")
    ).toBe(450);
  });
});

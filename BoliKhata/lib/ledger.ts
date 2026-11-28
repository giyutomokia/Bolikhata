
import { normalizeCustomerName } from "./parser";

export type Entry = {
  id: string;
  customer: string;
  amount: number;
  type: "credit" | "payment";
  note: string;
  createdAt: string;
};

export type Customer = {
  id: string;
  name: string;
  phone?: string;
};

export type Ledger = {
  customers: Customer[];
  entries: Entry[];
};

export const EMPTY_LEDGER: Ledger = {
  customers: [],
  entries: [],
};

export function customerBalance(
  ledger: Ledger,
  customerId: string
): number {
  return ledger.entries
    .filter((entry) => entry.customer === customerId)
    .reduce(
      (sum, entry) =>
        sum + (entry.type === "credit" ? entry.amount : -entry.amount),
      0
    );
}

export function overallOutstanding(ledger: Ledger): number {
  return ledger.customers.reduce(
    (sum, customer) =>
      sum + customerBalance(ledger, customer.id),
    0
  );
}

export function findDuplicateCustomer(
  ledger: Ledger,
  name: string
): Customer | undefined {
  const key = normalizeCustomerName(name).toLocaleLowerCase();

  return ledger.customers.find(
    (customer) =>
      normalizeCustomerName(customer.name).toLocaleLowerCase() === key
  );
}

export function addCustomer(
  ledger: Ledger,
  name: string
): {
  ledger: Ledger;
  customer: Customer;
  duplicate: boolean;
} {
  const canonicalName = normalizeCustomerName(name);

  if (!canonicalName) {
    throw new Error("Enter a valid customer name.");
  }

  const existing = findDuplicateCustomer(ledger, canonicalName);

  if (existing) {
    return {
      ledger,
      customer: existing,
      duplicate: true,
    };
  }

  const customer: Customer = {
    id: cryptoId(),
    name: canonicalName,
  };

  return {
    ledger: {
      ...ledger,
      customers: [...ledger.customers, customer],
    },
    customer,
    duplicate: false,
  };
}

/**
 * Normalize customer names and merge duplicate profiles.
 * Existing entries are remapped to the surviving customer ID.
 */
export function normalizeLedgerCustomers(ledger: Ledger): Ledger {
  const customersByName = new Map<string, Customer>();
  const customerIdMap = new Map<string, string>();

  for (const customer of ledger.customers) {
    const canonicalName = normalizeCustomerName(customer.name);

    if (!canonicalName) {
      customerIdMap.set(customer.id, customer.id);
      continue;
    }

    const key = canonicalName.toLocaleLowerCase();
    const existing = customersByName.get(key);

    if (existing) {
      customerIdMap.set(customer.id, existing.id);
    } else {
      const normalizedCustomer: Customer = {
        ...customer,
        name: canonicalName,
      };

      customersByName.set(key, normalizedCustomer);
      customerIdMap.set(customer.id, normalizedCustomer.id);
    }
  }

  const customers = Array.from(customersByName.values());

  const entries = ledger.entries.map((entry) => ({
    ...entry,
    customer: customerIdMap.get(entry.customer) ?? entry.customer,
  }));

  return {
    customers,
    entries,
  };
}

export function addEntry(
  ledger: Ledger,
  entry: Omit<Entry, "id" | "createdAt">
): Ledger {
  if (!Number.isFinite(entry.amount) || entry.amount <= 0) {
    throw new Error("Amount must be greater than zero.");
  }

  const customer = ledger.customers.find(
    (item) => item.id === entry.customer
  );

  if (!customer) {
    throw new Error("Choose a valid customer.");
  }

  if (
    entry.type === "payment" &&
    customerBalance(ledger, customer.id) < entry.amount
  ) {
    throw new Error(
      "Payment exceeds the customer's outstanding balance."
    );
  }

  return {
    ...ledger,
    entries: [
      {
        ...entry,
        id: cryptoId(),
        createdAt: new Date().toISOString(),
      },
      ...ledger.entries,
    ],
  };
}

function cryptoId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`;
}


export type ParsedAction = {
  type: "credit" | "payment" | "balance" | "unknown";
  customer?: string;
  customers?: string[];
  amount?: number;
  confidence: number;
  needsConfirmation: boolean;
  message: string;
};

const NAME_ALIASES: Record<string, string> = {
  "రమేష్": "Ramesh",
  "రమేశ్": "Ramesh",
  "రమేష్ గారు": "Ramesh",
  "రమేశ్ గారు": "Ramesh",
  "లాస్య": "Lasya",
  "సీత": "Sita",
  "సీతా": "Sita",
};

const numberWords: Record<string, number> = {
  ek: 1, एक: 1,
  do: 2, दो: 2,
  teen: 3, तीन: 3,
  char: 4, चार: 4,
  paanch: 5, पांच: 5,
  chhe: 6, छह: 6,
  saat: 7, सात: 7,
  aath: 8, आठ: 8,
  nau: 9, नौ: 9,
  das: 10, दस: 10,
  bees: 20, बीस: 20,
  pachaas: 50, पचास: 50,
  sau: 100, सौ: 100,
  hazaar: 1000, हजार: 1000,
};

const COMMAND_WORDS =
  /\b(?:can|could|you|please|tell|me|what|is|the|add|added|create|new|customer|to|for|of|balance|baki|baaki|udhaar|udhar|credit|payment|paid|pay|received|receive|give|gave|rupees?|rupaye|rupya|rs\.?|kitna|kitne|kitni|ka|ki|ke|ko|ne|mein|me|hai|batao|dikhao|how|much|and|aur|from|into|record|entry|khata|likho)\b/gi;

function cleanCustomerText(value: string): string {
  return value
    .normalize("NFC")
    .replace(/₹?\s*\d+(?:,\d{3})*(?:\.\d{1,2})?/g, " ")
    .replace(COMMAND_WORDS, " ")
    .replace(
      /రూపాయలు?|రూపాయి|బాలన్స్|బ్యాలెన్స్|బ్యాలెన్సు|ఎంత|ఉంది|బాకీ|అప్పు|క్రెడిట్|చెల్లించాడు|చెల్లించింది|కట్టాడు|కట్టింది|ఇచ్చాడు|ఇచ్చింది|పెట్టండి|పెట్టు|కు|గారికి|గారు|మరియు/g,
      " "
    )
    .replace(
      /बैलेंस|बकाया|बाकी|कितना|कितने|कितनी|बताओ|दिखाओ|उधार|रुपये|रुपया|जोड़ो|जोड़/g,
      " "
    )
    .replace(/[₹,.;!?।]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Canonicalizes customer names and removes accidental command words.
 */
export function normalizeCustomerName(value: string): string {
  const cleaned = cleanCustomerText(value);
  if (!cleaned) return "";

  return NAME_ALIASES[cleaned] ?? cleaned;
}

function cleanName(value: string): string | undefined {
  const name = normalizeCustomerName(value);
  return name || undefined;
}

function parseAmount(input: string): number | undefined {
  const normalized = input.toLowerCase().replace(/,/g, "");

  const numeric = normalized.match(
    /(?:₹|rs\.?|rupees?|रुपये?|రూపాయలు?|రూపాయి)?\s*(\d+(?:\.\d{1,2})?)/i
  );

  if (numeric) {
    const amount = Number(numeric[1]);
    return Number.isFinite(amount) ? amount : undefined;
  }

  const tokens = normalized.split(/\s+/);

  for (let i = 0; i < tokens.length; i++) {
    const current = numberWords[tokens[i]];
    if (current === undefined) continue;

    const next = tokens[i + 1];

    if (next && ["sau", "सौ", "hazaar", "हजार"].includes(next)) {
      return current * numberWords[next];
    }

    return current;
  }

  return undefined;
}

function splitCustomerNames(value: string): string[] {
  return value
    .split(/\s+(?:and|aur|और|మరియు)\s+|[,;&]+/i)
    .map(cleanName)
    .filter((name): name is string => Boolean(name));
}

function parseCustomers(input: string): string[] {
  const text = input.trim();

  // Telugu balance: రమేష్ బాలన్స్ ఎంత?
  const teluguBalance = text.match(
    /^(.+?)\s+(?:బాలన్స్|బ్యాలెన్స్|బ్యాలెన్సు|బాకీ)\s*(?:ఎంత|ఎంత ఉంది)?[?!.।]*$/u
  );

  if (teluguBalance?.[1]) {
    return splitCustomerNames(teluguBalance[1]);
  }

  // "Balance of Ramesh and Lasya"
  const balanceOf = text.match(
    /(?:balance|baki|baaki)\s+(?:of\s+)?(.+?)\s*$/i
  );

  if (balanceOf?.[1]) {
    return splitCustomerNames(balanceOf[1]);
  }

  // "Ramesh and Lasya balance"
  const namesBeforeBalance = text.match(
    /^(.+?)\s+(?:balance|baki|baaki)\b/i
  );

  if (namesBeforeBalance?.[1]) {
    return splitCustomerNames(namesBeforeBalance[1]);
  }

  // "Ramesh ka balance"
  const beforeBalance = text.match(
    /^(.+?)\s+(?:ka|ki|ke)\s+(?:balance|baki|baaki)\b/i
  );

  if (beforeBalance?.[1]) {
    return splitCustomerNames(beforeBalance[1]);
  }

  // Transaction commands: remove command words and amounts.
  const cleaned = cleanCustomerText(text);

  return cleaned ? splitCustomerNames(cleaned) : [];
}

export function parseTransaction(input: string): ParsedAction {
  const text = input.trim();
  const lower = text.toLowerCase();

  if (!text) {
    return {
      type: "unknown",
      confidence: 0,
      needsConfirmation: true,
      message: "Please say or type a transaction.",
    };
  }

  // Detect transaction intent BEFORE checking for balance.
  // Telugu "బాకీ పెట్టు" means add credit, not check balance.
  const isPayment =
    /\b(paid|payment|received|receive|pay|jama|diya|diye|de\s+diya)\b|మిలా|దే\s*దియా|చుకాయా|చెల్లించ|కట్టా|ఇచ్చా/i.test(
      lower
    );

  const isCredit =
    /\b(add|added|create|udhaar|udhar|khata|likho|give|gave|credit)\b|उधार|लिखो|खाते में|बकाया जोड़ो|బాకీ\s*పెట్టు|అప్పు|క్రెడిట్|పెట్టండి|పెట్టు/i.test(
      lower
    );

  // BALANCE QUERY: only when there is no transaction command.
  const isBalance =
    !isPayment &&
    !isCredit &&
    (
      /\bbalance\b|\bbaki\b|\bbaaki\b|kitna\s+baki|बकाया|बाकी|बैलेंस|నిల్వ|బాకీ|బ్యాలెన్స్|బాలన్స్|బ్యాలెన్సు|ఎంత\s*ఉంది|ఎంత\s*బ్యాలెన్స్|బ్యాలెన్స్\s*ఎంత/i.test(
        lower
      )
    );

  if (isBalance) {
    const customers = parseCustomers(text);

    return {
      type: "balance",
      customer: customers[0],
      customers,
      confidence: customers.length ? 0.94 : 0.75,
      needsConfirmation: false,
      message: customers.length
        ? "Checking the outstanding balance."
        : "Please tell me the customer name.",
    };
  }

  const amount = parseAmount(text);
  const customers = parseCustomers(text);

  if (!isPayment && !isCredit) {
    return {
      type: "unknown",
      customer: customers[0],
      customers,
      amount,
      confidence: 0.3,
      needsConfirmation: true,
      message: "I couldn't tell whether this is a new credit or a payment.",
    };
  }

  if (isPayment && isCredit) {
    return {
      type: "unknown",
      customer: customers[0],
      customers,
      amount,
      confidence: 0.45,
      needsConfirmation: true,
      message:
        "I heard both credit and payment words. Please choose the correct action.",
    };
  }

  const confidence =
    amount && amount > 0
      ? customers.length
        ? 0.94
        : 0.78
      : 0.42;

  return {
    type: isPayment ? "payment" : "credit",
    customer: customers[0],
    customers,
    amount,
    confidence,
    needsConfirmation:
      confidence < 0.85 || !amount || !customers.length,
    message: isPayment ? "Record a payment" : "Add a credit",
  };
}

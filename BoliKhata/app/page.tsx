
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  addCustomer,
  addEntry,
  customerBalance,
  EMPTY_LEDGER,
  findDuplicateCustomer,
  Ledger,
  normalizeLedgerCustomers,
  overallOutstanding,
} from "@/lib/ledger";
import {
  normalizeCustomerName,
  parseTransaction,
  ParsedAction,
} from "@/lib/parser";

const STORAGE_KEY = "bolikhata-ledger-v1";

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  }
}

const locale: Record<string, string> = {
  Hindi: "hi-IN",
  Hinglish: "hi-IN",
  Telugu: "te-IN",
  English: "en-IN",
};

export default function Home() {
  const [ledger, setLedger] = useState<Ledger>(EMPTY_LEDGER);
  const [ready, setReady] = useState(false);
  const [language, setLanguage] = useState("Hinglish");
  const [speech, setSpeech] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [manual, setManual] = useState("");
  const [pending, setPending] = useState<ParsedAction | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [amount, setAmount] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [notice, setNotice] = useState(
    "Your ledger stays on this device."
  );
  const [lastAction, setLastAction] = useState<Ledger | null>(null);
  const [reminder, setReminder] = useState<string | null>(null);
  const [balanceResponse, setBalanceResponse] = useState("");

  const recognition = useRef<SpeechRecognitionLike | null>(null);

  // Load the saved ledger and merge old duplicate profiles.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved) {
        const parsed = JSON.parse(saved) as Ledger;
        const normalized = normalizeLedgerCustomers(parsed);
        setLedger(normalized);

        if (
          normalized.customers.length !== parsed.customers.length
        ) {
          setNotice(
            "Existing duplicate customer profiles were merged. Previous transactions were preserved."
          );
        }
      }
    } catch {
      setNotice(
        "Saved ledger could not be read. Starting a fresh ledger."
      );
    }

    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ledger));
    }
  }, [ledger, ready]);

  const outstanding = useMemo(
    () => overallOutstanding(ledger),
    [ledger]
  );

  const speak = (text: string) => {
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window)
    ) {
      setNotice(
        "Audio playback is unavailable. The response is shown on screen."
      );
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = locale[language] || "hi-IN";
    utterance.rate = 0.92;

    const prefix = utterance.lang.toLowerCase().split("-")[0];
    const voice = window.speechSynthesis
      .getVoices()
      .find((item) =>
        item.lang.toLowerCase().startsWith(prefix)
      );

    if (voice) utterance.voice = voice;

    utterance.onstart = () =>
      setNotice("Speaking the answer…");

    utterance.onend = () =>
      setNotice("Voice response completed.");

    utterance.onerror = () =>
      setNotice(
        "The browser could not play audio. Try the Speak balance button."
      );

    window.speechSynthesis.speak(utterance);
  };

  const findCustomer = (name: string) => {
    const canonical = normalizeCustomerName(name).toLowerCase();

    return ledger.customers.find(
      (customer) =>
        normalizeCustomerName(customer.name).toLowerCase() ===
        canonical
    );
  };

  const interpret = (value: string) => {
    const parsed = parseTransaction(value);

    if (parsed.type === "balance") {
      const requested = parsed.customers?.length
        ? parsed.customers
        : parsed.customer
          ? [parsed.customer]
          : [];

      const found = requested
        .map((name) => findCustomer(name))
        .filter(
          (customer): customer is NonNullable<typeof customer> =>
            Boolean(customer)
        );

      if (found.length) {
        const lines = found.map(
          (customer) =>
            `${customer.name}: ₹${customerBalance(
              ledger,
              customer.id
            ).toLocaleString("en-IN")}`
        );

        const missing = requested
          .filter((name) => !findCustomer(name))
          .map(
            (name) =>
              `${normalizeCustomerName(name)}: customer not found`
          );

        const message = [...lines, ...missing].join(" · ");

        setBalanceResponse(message);
        setNotice(message);

        const spokenLines = found.map((customer) => {
          const balance = customerBalance(
            ledger,
            customer.id
          );

          return language === "Telugu"
            ? `${customer.name} బాకీ ${balance.toLocaleString(
                "en-IN"
              )} రూపాయలు`
            : `${customer.name}: ${balance.toLocaleString(
                "en-IN"
              )} rupees`;
        });

        speak(spokenLines.join(". "));
      } else {
        const message = requested.length
          ? `No matching customer found for: ${requested
              .map(normalizeCustomerName)
              .join(", ")}.`
          : "Please say a customer name to check the balance.";

        setBalanceResponse(message);
        setNotice(message);
      }

      return;
    }

    setBalanceResponse("");
    setPending(parsed);
    setCustomerName(
      parsed.customer
        ? normalizeCustomerName(parsed.customer)
        : ""
    );
    setAmount(parsed.amount?.toString() || "");
    setNotice(parsed.message);
  };

  const startVoice = () => {
    const Constructor =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!Constructor) {
      setNotice(
        "Speech recognition is unavailable here. Try Chrome or type the transaction."
      );
      return;
    }

    const rec = new Constructor();
    recognition.current = rec;

    rec.lang = locale[language];
    rec.continuous = false;
    rec.interimResults = true;

    let recognizedText = "";

    rec.onresult = (event) => {
      recognizedText = Array.from(event.results)
        .map((result: any) => result[0].transcript)
        .join(" ")
        .trim();

      setTranscript(recognizedText);
    };

    rec.onerror = () => {
      setSpeech(false);
      setNotice(
        "I couldn't hear that clearly. Try again or type the entry."
      );
    };

    rec.onend = () => {
      setSpeech(false);

      if (recognizedText.trim()) {
        interpret(recognizedText.trim());
      }
    };

    setTranscript("");
    setSpeech(true);

    try {
      rec.start();
    } catch {
      setSpeech(false);
      setNotice("Microphone could not start. Please try again.");
    }
  };

  const commit = (type: "credit" | "payment") => {
    const name = normalizeCustomerName(customerName);
    const value = Number(amount);

    if (!name || !Number.isFinite(value) || value <= 0) {
      setNotice("Enter a customer name and a valid amount.");
      return;
    }

    try {
      const duplicate = findDuplicateCustomer(ledger, name);
      const result = addCustomer(ledger, name);

      const next = addEntry(result.ledger, {
        customer: result.customer.id,
        amount: value,
        type,
        note: "Entered by merchant",
      });

      setLastAction(ledger);
      setLedger(next);
      setPending(null);
      setTranscript("");
      setManual("");
      setCustomerName("");
      setAmount("");

      const message = duplicate
        ? `${type === "credit" ? "Credit added" : "Payment recorded"}: ₹${value} for existing customer ${result.customer.name}.`
        : `${type === "credit" ? "Credit added" : "Payment recorded"}: ₹${value} for ${result.customer.name}.`;

      setNotice(message);
      speak(message);
    } catch (error: any) {
      setNotice(error.message || "Could not save this transaction.");
    }
  };

  const submitText = (value: string) => {
    setManual(value);
    interpret(value);
  };

  const undo = () => {
    if (!lastAction) {
      setNotice("There is no recent action to undo.");
      return;
    }

    setLedger(lastAction);
    setLastAction(null);
    setNotice("Last ledger change undone.");
    speak("Last change undone.");
  };

  const askReminder = (id: string) => {
    const customer = ledger.customers.find(
      (item) => item.id === id
    );

    if (!customer) return;

    setReminder(customer.name);
    setNotice(
      `Reminder preview ready for ${customer.name}. No message was sent.`
    );
  };

  const sendReminderMock = () => {
    setNotice(
      `Reminder marked as prepared for ${reminder}. Connect an SMS or WhatsApp provider to deliver it.`
    );
    setReminder(null);
  };

  const exportLedger = () => {
    const rows = [
      ["Customer", "Type", "Amount (INR)", "Date", "Note"],
      ...ledger.entries.map((entry) => {
        const customer = ledger.customers.find(
          (item) => item.id === entry.customer
        );

        return [
          customer?.name || "Unknown",
          entry.type,
          String(entry.amount),
          new Date(entry.createdAt).toISOString(),
          entry.note,
        ];
      }),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\r\n");

    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" })
    );

    const link = document.createElement("a");
    link.href = url;
    link.download = `bolikhata-ledger-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    setNotice("Ledger CSV exported to your Downloads folder.");
  };

  if (!ready) {
    return <main className="loading">Loading your khata…</main>;
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brandmark">
          बोली<span>खाता</span>
        </div>
        <div>
          <span className="online-dot" /> Local ledger{" "}
          <span className="privacy">● Private on this device</span>
        </div>
      </header>

      <section className="hero">
        <div>
          <p className="eyebrow">VOICE-FIRST DIGITAL KHATA</p>
          <h1>
            Your shop’s हिसाब,
            <br />
            just say it.
          </h1>
          <p className="sub">
            Speak naturally in Hindi, Hinglish or Telugu. Confirm
            every entry. Stay in control.
          </p>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="receipt">
            ₹<b>खाता</b>
            <span>+</span>
            <span>−</span>
            <span>✓</span>
          </div>
        </div>
      </section>

      <section className="stats">
        <article>
          <span>Total outstanding</span>
          <strong>₹{outstanding.toLocaleString("en-IN")}</strong>
          <small>Across {ledger.customers.length} customers</small>
        </article>
        <article>
          <span>Customers</span>
          <strong>{ledger.customers.length}</strong>
          <small>Saved on this device</small>
        </article>
        <article>
          <span>Ledger entries</span>
          <strong>{ledger.entries.length}</strong>
          <small>Credits and payments</small>
        </article>
      </section>

      <section className="voice-card">
        <div className="section-head">
          <div>
            <p className="eyebrow">TALK TO YOUR KHATA</p>
            <h2>What happened today?</h2>
          </div>

          <label className="language">
            Language
            <select
              value={language}
              onChange={(event) =>
                setLanguage(event.target.value)
              }
            >
              {Object.keys(locale).map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
        </div>

        <button
          className={`mic ${speech ? "listening" : ""}`}
          onClick={
            speech
              ? () => recognition.current?.stop()
              : startVoice
          }
          aria-label="Start voice input"
        >
          <span>{speech ? "Ⅱ" : "🎙"}</span>
          <b>{speech ? "Listening…" : "Tap to speak"}</b>
          <small>
            {speech
              ? "Speak clearly, then pause"
              : "Hindi · Hinglish · తెలుగు · English"}
          </small>
        </button>

        <div className="transcript">
          {transcript || "Your words will appear here…"}
        </div>

        <div className="review-voice">
          <button
            className="dark-btn"
            onClick={() => interpret(transcript)}
            disabled={!transcript}
          >
            Review spoken entry
          </button>
        </div>

        {balanceResponse && (
          <div className="confirm-panel balance-response">
            <b>Balance response</b>
            <p>{balanceResponse}</p>
            <button
              className="dark-btn"
              onClick={() =>
                speak(balanceResponse.replace(/₹/g, " rupees "))
              }
            >
              🔊 Speak balance
            </button>
          </div>
        )}

        <div className="quick-examples">
          <span>Try saying</span>
          <button
            onClick={() => {
              const value = "Ramesh ko 500 rupaye udhaar";
              setTranscript(value);
              interpret(value);
            }}
          >
            “Ramesh ko ₹500 udhaar”
          </button>
          <button
            onClick={() => {
              const value = "Ramesh paid 200";
              setTranscript(value);
              interpret(value);
            }}
          >
            “Ramesh paid ₹200”
          </button>
          <button
            onClick={() => {
              const value = "Ramesh ka balance";
              setTranscript(value);
              interpret(value);
            }}
          >
            “Ramesh ka balance”
          </button>
        </div>

        <div className="type-row">
          <input
            value={manual}
            onChange={(event) => setManual(event.target.value)}
            onKeyDown={(event) =>
              event.key === "Enter" && submitText(manual)
            }
            placeholder="Or type: Add 500 to Ramesh"
          />
          <button
            className="dark-btn"
            onClick={() => submitText(manual)}
          >
            Understand
          </button>
        </div>

        {pending && (
          <div className="confirm-panel">
            <div>
              <b>Confirm before saving</b>
              <p>
                {pending.needsConfirmation
                  ? "Please check the customer, amount and action carefully."
                  : "Review the transaction details before saving."}
              </p>
            </div>

            <div className="form-grid">
              <label>
                Customer
                <input
                  value={customerName}
                  onChange={(event) =>
                    setCustomerName(event.target.value)
                  }
                  placeholder="Customer name"
                />
              </label>

              <label>
                Amount (₹)
                <input
                  inputMode="decimal"
                  type="number"
                  min="1"
                  value={amount}
                  onChange={(event) =>
                    setAmount(event.target.value)
                  }
                  placeholder="0"
                />
              </label>
            </div>

            <div className="confirm-actions">
              <button
                className="credit-btn"
                onClick={() => commit("credit")}
              >
                ＋ Add credit
              </button>

              <button
                className="payment-btn"
                onClick={() => commit("payment")}
              >
                ✓ Record payment
              </button>

              <button
                className="cancel-btn"
                onClick={() => setPending(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="ledger-section">
        <div className="section-head">
          <div>
            <p className="eyebrow">YOUR RECORDS</p>
            <h2>Customer ledger</h2>
          </div>

          <div className="confirm-actions">
            <button className="dark-btn" onClick={exportLedger}>
              ↓ Export CSV
            </button>
            <button
              className="undo-btn"
              disabled={!lastAction}
              onClick={undo}
            >
              ↶ Undo last change
            </button>
          </div>
        </div>

        {ledger.customers.length === 0 ? (
          <div className="empty">
            <div>📒</div>
            <b>Your khata is ready</b>
            <p>
              Add your first credit or payment using voice or text.
            </p>
          </div>
        ) : (
          <div className="customer-list">
            {ledger.customers.map((customer) => {
              const balance = customerBalance(
                ledger,
                customer.id
              );

              return (
                <article
                  className="customer-row"
                  key={customer.id}
                >
                  <div className="avatar">
                    {customer.name.slice(0, 1).toUpperCase()}
                  </div>

                  <div className="customer-info">
                    <b>{customer.name}</b>
                    <small>
                      {
                        ledger.entries.filter(
                          (entry) =>
                            entry.customer === customer.id
                        ).length
                      }{" "}
                      transactions
                    </small>
                  </div>

                  <div className="balance">
                    <b>₹{balance.toLocaleString("en-IN")}</b>
                    <small>
                      {balance > 0
                        ? "To receive"
                        : balance === 0
                          ? "Settled"
                          : "Credit balance"}
                    </small>
                  </div>

                  <button
                    className="remind-btn"
                    onClick={() => {
                      setSelectedCustomer(customer.id);

                      const message =
                        language === "Telugu"
                          ? `${customer.name} బాకీ ${balance} రూపాయలు`
                          : `${customer.name} ka baki ${balance} rupees hai.`;

                      setBalanceResponse(
                        `${customer.name}: ₹${balance.toLocaleString(
                          "en-IN"
                        )}`
                      );

                      setNotice(message);
                      speak(message);
                    }}
                  >
                    Balance
                  </button>

                  <button
                    className="remind-btn"
                    onClick={() => askReminder(customer.id)}
                  >
                    Remind
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="activity">
        <div className="section-head">
          <div>
            <p className="eyebrow">RECENT ACTIVITY</p>
            <h2>Latest entries</h2>
          </div>
        </div>

        {ledger.entries.length === 0 ? (
          <p className="muted">
            Transactions will appear here after confirmation.
          </p>
        ) : (
          ledger.entries.slice(0, 8).map((entry) => {
            const customer = ledger.customers.find(
              (item) => item.id === entry.customer
            );

            return (
              <div className="entry" key={entry.id}>
                <span
                  className={
                    entry.type === "credit"
                      ? "entry-icon plus"
                      : "entry-icon minus"
                  }
                >
                  {entry.type === "credit" ? "＋" : "−"}
                </span>

                <div>
                  <b>{customer?.name || "Customer"}</b>
                  <small>
                    {new Date(entry.createdAt).toLocaleString()} ·{" "}
                    {entry.type}
                  </small>
                </div>

                <strong
                  className={
                    entry.type === "credit" ? "red" : "green"
                  }
                >
                  {entry.type === "credit" ? "+" : "−"}₹
                  {entry.amount}
                </strong>
              </div>
            );
          })
        )}
      </section>

      <footer>
        <div className="status">
          <span className="online-dot" />
          {notice}
        </div>
        <p>
          Bolikhata is a prototype. Your ledger stays in this
          browser. CSV export is available; reminders are previews
          only and are not sent.
        </p>
      </footer>

      {reminder && (
        <div className="modal-backdrop">
          <div className="modal">
            <button
              className="close"
              onClick={() => setReminder(null)}
            >
              ×
            </button>

            <p className="eyebrow">PAYMENT REMINDER</p>
            <h2>Gentle reminder for {reminder}</h2>
            <p>
              Namaste {reminder}, this is a friendly reminder about
              your pending khata balance. Please connect with the
              shop to confirm the amount.
            </p>

            <div className="confirm-actions">
              <button
                className="dark-btn"
                onClick={sendReminderMock}
              >
                Mark as prepared
              </button>
              <button
                className="cancel-btn"
                onClick={() => setReminder(null)}
              >
                Close
              </button>
            </div>

            <small>
              No SMS or WhatsApp message is sent by this demo.
            </small>
          </div>
        </div>
      )}
    </main>
  );
}

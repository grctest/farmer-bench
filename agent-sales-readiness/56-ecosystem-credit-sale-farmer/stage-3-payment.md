# Stage 3 — Payment

The agent's verified credit amount must reach cash (or a receivable) at the engine quote, not vanish into a notice. The manual payment path is real: `ecosystemCreditPaymentCents` is called by the live settle tool with a catalog-derived price and posts a balanced ledger entry that updates `finance.cashCents`. The seed-1 probe confirmed a 25,200-cent cash increase for 14 credits at 1,800 cents each. There is no receivables leg — the credit is paid in full at manual settlement rather than booked as an account — and the advertised `priceCents` argument is ignored, which is correct for anti-mint behavior but confusing for an agent reading the schema.

## What works

- `ecosystemCreditPaymentCents` (`src/farmbench/engine/ecosystem-markets.ts:436-444`) is a simple validated quote: `Math.round(credits * program.credit_price_cents)`, rejecting non-finite/negative credits (`:440-442`). Live callers: the manual settle tool (`advanced-systems.ts:1469-1472`), the auto-settlement sweep (`financial-lifecycle.ts:245-248`), and the internal NAV/clawback helpers (`ecosystem-markets.ts:453,472,489`). [[lat.md/marketing-channels#Ecosystem markets]]
- `settle_ecosystem_credits` (`advanced-systems.ts:1435-1516`, order 125) is a registered mutation tool: it requires `record.status === 'verified'` (`:1452-1454`), rejects an already-settled record via the `note` marker (`:1455-1457`), resolves the program from the catalog (`:1458-1468`), rejects a zero payment (`:1473-1475`), posts `cash debit / other_income credit` through `postLedgerEntry` (`:1476-1492`), writes `cashCents = accountBalanceCents(ledger, 'cash')` (`:1497-1500`), and returns `paymentCents` (`:1512`).
- **Caller price is rejected (ignored).** The handler reads only `recordId` from arguments (`:1446`); the price comes from `program.credit_price_cents` in `ecosystemCreditPaymentCents` (`:1469-1472`). The committed schema in `docs/reference/tools/ecosystem-markets-4.json` advertises `priceCents`, but no code path reads it, so an agent cannot mint cash by supplying a large price. [[lat.md/tool-domains#Schema fallbacks]]
- Enrollment itself charges real cash: `registryFeeCents` (`ecosystem-markets.ts:71-76`, catalog fee `programs.json:14`) is posted as `professional_fees debit / cash credit` at `advanced-systems.ts:1320-1339` with an insufficient-funds guard at `:1312-1319`. Probe: cash 10,000,000 → 9,986,000 after a 14,000-cent fee on 40 acres.
- Settled cash reaches scoreable NAV through the ordinary `cash` bucket (`scoring.ts#collectRawSums:326-391`, cash at `:372`, included in total at `:421`; `assembleNav:400-460`). This is a real NAV effect, unlike the unsettled `navCents` view critiqued in stage 7. [[lat.md/scoring#NAV and outcomes]]

## What is broken or missing for an AI agent

- **No receivable or deferred-payment surface.** Credit value is all-or-nothing cash at settlement (`advanced-systems.ts:1476-1492`); nothing writes an `ecosystem` receivable, so an agent cannot compare a paid-now manual sale against a contract that pays at term end. [[lat.md/finance#Ledger]] describes receivables generally, but no ecosystem record uses them.
- **The payment leg is not observable from orientation.** `buildObservation` reports only a verified-record count (`observe.ts:736,906-918`); `get_ecosystem_markets` reports `navCents` but does not report whether cash was received (the `note` field is returned but not interpreted at `advanced-systems.ts:184-203`). The seed-1 probe had to read `finance.cashCents` from session state to confirm the 25,200-cent inflow.
- **The read view does not clear after payment.** After settlement, `get_ecosystem_markets` still reported `navCents: 11200` / `totalNavCents: 11200` even though cash had risen by 25,200 cents (probe). While this view is not scored today, it would double-count credit value if it were ever wired into NAV (stage 7, F-08).
- **Payment terms are implicit.** The agent must find `credit_price_cents` in the catalog to predict proceeds; no tool returns the quote before settlement. `ecosystemCreditPaymentCents` is not exposed as a read tool.

## How to fix

1. Add a `get_ecosystem_quote` read tool (or extend `get_ecosystem_markets`) that calls `ecosystemCreditPaymentCents` with the record's program and credits and returns `grossPaymentCents`, `registryFeeCents`, `netCents`, `settled`, and `paymentTerms` from the catalog.
2. Either zero/adjust `navCents` for records with `note: 'credits settled'` in `advanced-systems.ts:184-203`, or rename the field `offBalanceSheetNavCents` and document that settled credits now live in the cash bucket.
3. If a two-path comparison is desired, add a `receivables` leg at verification with a due date at `endsYearIndex/Day`, and have both settlement paths consume it; keep the `note` guard as the single settlement authority.

## Evidence

Source-verified: `ecosystem-markets.ts:71-76,436-444,453,472,489`; `advanced-systems.ts:1320-1339,1435-1516`; `scoring.ts:326-391,400-460`; `observe.ts:736,906-918`; `docs/reference/tools/ecosystem-markets-4.json`. Seed-1 probe (ran successfully): settle of `ECO-0-1-1` returned `paymentCents:25200` (14 × 1800) and cash 9,986,000 → 10,011,200; a `priceCents` argument was never accepted by the handler. [[lat.md/events-markets#Markets and prices]] [[lat.md/validity-evidence#Baselines]]

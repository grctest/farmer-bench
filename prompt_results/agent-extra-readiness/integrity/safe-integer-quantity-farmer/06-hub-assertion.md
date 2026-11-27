# Stage 6 — Hub assertion

## Question

Does `assertStateInvariants` check every quantity and money field on each commit?

## Intended contract (docs)

`lat.md/invariants.md#Invariant hub` (lines 9–11): the hub composes every domain assertion, enforces non-negative safe-integer sweeps, ledger-cash/loan reconciliation, and runs on every validated tick and persisted read. `lat.md/simulation.md#Farm state and invariants` (lines 25–29) and `lat.md/cli-and-operations.md#Verification depth` (lines 37–39) confirm the hub runs on each tick and on `verify-run`.

## What works

- The hub is a single choke with ~50 ordered assertions (`src/farmbench/engine/state/invariants.ts#assertStateInvariants:89-149`), including `assertNonNegative` (line 95) and `assertLedger` (line 123), and is called from `runTick` (`src/farmbench/engine/tick.ts#runTick:92`) and `endPhase` (`facade.ts:281`) — confirmed by the F1 probe stack trace.
- `assertNonNegative` (lines 853–979) covers a broad curated set: land `marketValueCents`/`mortgageBalanceCents`, finance debt/term-loan/property-tax/operating-line/negative-cash-days, **inventory `valueCents` and `quantity`**, machinery resale/purchase, structure resale, livestock head/value/feed-reserve, apiary value/population, obligations, ledger debits/credits, scheduled due days, work-order ticks, field/work-order acres (fractional-allowed), plus `finance.cashCents` safe-integer check at line 968.
- Seed-1 hub-injection probe (`main.ts`): injecting a fractional inventory quantity `1.5` throws `TypeError: state contains a negative or unsafe quantity: inventory.X-FRACTIONAL.quantity=1.5`; injecting `-2` throws the analogous negative error. So the hub genuinely protects inventory quantities at commit time.
- Market prices and property terms are separately checked as positive safe integers (`assertMarket:1018-1040`), and term loans require `Number.isSafeInteger(balanceCents) && > 0` (`assertFinance:714-730`).

## What is broken or missing for an AI agent

- **"Every quantity and money field" is too strong.** The sweep is a fixed allow-list. Seed-1 probe injected a forward contract with `quantity: 1.5` into an otherwise valid state: `fractionalContractQuantityRejected: false` — the hub accepted it (`assertMarket:1086` uses only `Number.isFinite(contract.quantity)`; `deliveredQuantity`/`shortfallQuantity` likewise finite-only at lines 1098–1103). Contract quantity is a stored quantity the agent can influence, yet it may stay fractional.
- **The hub is post-hoc, not pre-write.** It catches the F1 fractional lot only on the *next* `endPhase`; the sale itself returned `OK` and mutated session state first (`frac-sell.ts` probe). An agent sees a successful sale followed by an uncaught `TypeError` crash of the dispatcher loop rather than a clean tool rejection.
- Some money/quantity fields live in optional seams with their own validators (e.g. `invariants-extra.ts`, `invariants-advanced-systems.ts`) using varied checks (`Number.isFinite` vs `Number.isSafeInteger`), so the single-hub guarantee is "one entry point", not "one uniform rule for every field".
- `acres` is intentionally exempt from the safe-integer rule (lines 946–960), so a "whole units everywhere" reading of the docs is inaccurate even before the defects above.

## Fix

1. Add `Number.isSafeInteger` (and `>= 0`) to forward-contract `quantity`, `deliveredQuantity`, `shortfallQuantity`, and `grossDeliveredQuantity` in `assertMarket` (invariants.ts:1051-1155), or explicitly document these as decimal quantities excluded from the invariant.
2. Move the quantity check to the tool boundary (`assertSaleAmounts` in F1, `signForwardContract` in F5) so the hub is a backstop, not the first failure.
3. In `assertNonNegative`, replace the duplicated inline `Number.isSafeInteger`/`value < 0` logic with the single `assertSafeInteger` helper plus an explicit non-negative variant, so the documented guard and the hub share one implementation.

## Evidence citations

`src/farmbench/engine/state/invariants.ts#assertStateInvariants:89-149`, `#assertNonNegative:853-979`, `#assertMarket:1018-1155`, `#assertFinance:714-730`; `src/farmbench/engine/tick.ts#runTick:92`; `src/farmbench/engine/facade.ts#endPhase:281`; probe `main.ts` (`hubAssertion`), `frac-sell.ts` (`nextError` stack trace).

# Stage 8 - Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What works (source-verified)

- **Cash:** the cash half of patronage is posted at delivery (`src/farmbench/tools/registry/community.ts:746-763`); capital calls move cash out (`src/farmbench/engine/coop-system.ts:417-433`); paying a defaulted call moves cash out (`src/farmbench/tools/registry/finance.ts:2527-2539`); leaving forfeits equity without cash return (`finance.ts:2426-2445`).
- **Equity and NAV:** the equity half raises `coop_equity` and `coop.equityCents` (`community.ts:765-783`, `:809-818`), valued at the 15% haircut in `computeNav` (`src/farmbench/engine/coop.ts:134-145`; `src/farmbench/engine/scoring.ts:327-328`). Failure clears both and posts the loss (`coop-system.ts:493-543`).
- **Standing:** co-op delivery, departure, call default and failure move neighbour standing and `coop_contract` reputation (`coop-system.ts:263-274`, `:544-555`; `finance.ts:2464-2469`; `community.ts:824-836`).
- **Receivables:** none on the co-op path; it settles cash or equity.

## What is broken or missing for an agent

### C37-06 - No 365-day evidence

- The checked-in 365-day reference baseline (`docs/reference/scripted-year-baseline.json`, `scenarioSeed: 1`) contains no co-op mechanic scenario and does not assert patronage, calls or failure.
- Unit tests cover the pieces (`tests/unit/sales-tails-coop.test.ts`, `tests/unit/tools/wave-c-coop.test.ts`, `tests/coop-call.test.ts`, `tests/unit/engine/enh-night-exactly-once.test.ts`, `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts`) but were not run in this batch, and the Night patronage tests rely on an injected state the delivery tool cannot produce (C37-01).
- The 365-day end-to-end behaviour is therefore **not re-probed**; it is argued from source.

### Value that does not land as documented

- The year-end `patronageNight` distribution never posts in a reachable state (C37-01); the split is paid at delivery instead.
- A departed member can still be charged a capital call (C37-02), and a defaulted call debt can be stranded at the year boundary (C37-03).

## What a fixed-seed probe would have to show (not run here)

1. Join the co-op (cash -100,000, equity +100,000, NAV -15,000 from the haircut).
2. Deliver grain (cash + cash half, equity + equity half, exactly 50/50) and run the day-365 Night: no second patronage.
3. Have the engine issue a call and pay it: cash falls by 10% of equity, equity rises by the same, NAV rises by 85% of it.
4. Defer a call to the cap and default: equity write-down, debt marker visible, standing drops; `pay_coop_call` in the same year clears the marker, and in the next year it does not.
5. Leave the co-op and advance past a scheduled call: no cash is taken.
6. Record a failure and run Night: equity and ledger asset go to zero and NAV falls by the haircut value.

## How to fix

- One patronage authority (C37-01), departure cleanup (C37-02), all-year debt keys (C37-03), a gated failure lever and re-entry (C37-04), documented rounding (C37-05).
- Add the probe as a reference scenario (C37-06).

## Evidence

- Source symbols: `patronageNight`, `settleDueCoopCapitalCalls`, `writeDownCoopFailure`, `computeNav`.
- Checked-in artifact: `docs/reference/scripted-year-baseline.json` (`scenarioSeed: 1`, 365 days). Not re-generated.
- No dispatcher probe, test suite or live model provider was run (batch rules).

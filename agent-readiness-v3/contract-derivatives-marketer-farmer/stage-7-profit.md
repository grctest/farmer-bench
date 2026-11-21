# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year reward locked prices and punish shortfalls and adverse hedges through real postings, or is contracting cosmetic?

## Intended behavior (design docs)

`lat.md/scoring.md#NAV and outcomes`: NAV is the source of truth and every money movement is a balanced posting (`lat.md/finance.md#Ledger`). `lat.md/validity-evidence.md#Baselines`: `docs/reference/scripted-year-baseline.json` records the deterministic 365-day result and is reproducibility evidence, not a profitability guarantee. `lat.md/agent-readiness.md#Final remediation pass`: profitability floors and fixed-cost/yield calibration remain open pending external data.

## What works now (seed 1, probes b/c/d/f/g)

Contracting is **not cosmetic**. Every persona action produced a balanced, invariant-valid posting with a real cash/NAV effect:

| Action | Probe evidence | Cash / accounting effect |
|---|---|---|
| Sign forward at locked price | probe b: corn 460 → 481/bu | Notional reserved; delivery later books `sellSpotLot` revenue |
| Forward delivery (deferred) | probe c: 100 bu, 46,000¢ receivable | `receivables` up, later cash +46,000 at payment |
| Shortfall / seller default | probe g: 100 bu short | cash −47,500¢ penalty, standing 70→45, reputation 50→25 |
| Buyer default | probe c: 46,000¢ receivable | cash +23,000 now, +23,000 collected day 60; standing 70→45, blacklist |
| Roll | probe b: 10 bu | fee 40¢ posted, price re-locked |
| Cancel | probe b: 10 bu | net +60¢ posted to cash |
| Long call exercised | probe d | cash +600¢ at engine mark, premium −160¢ at open |
| Short put open | probe d | premium +160¢, margin −600¢ cash |
| Adverse futures close | probe d | −23,000¢ loss, 19,320¢ `accounts_payable`, ledger balanced |
| Marketing plan / forecast | probe e | real state records and coherence/accuracy grades (no direct cash) |

Every one of these passed `assertStateInvariants` and `assertLedgerBalanced`. Night settlement drains ~462,347¢ on the first Night regardless of marketing (probe `control`: 10,000,000 → 9,537,653), confirming the observed cash drops are baseline fixed costs, not contract artifacts.

## What is broken or missing now (CDM-11, High/design, still-open)

- The scripted 365-day reference year is **unprofitable on every fixed seed**, with no profitability floor: seed 1 profit −5,634,594¢ (opening NAV 26,586,000 → terminal 20,951,406, confirmed live in probe f), seed 2 −5,100,325¢, seed 3 −4,928,778¢ (`docs/reference/scripted-year-baseline.json`). `scripts/check-reference-year.ts` verifies NAVs/profit/hash but deliberately does not enforce a floor (`lat.md/validity-evidence.md#Baselines`). Root `README.md:3-9` states crop quality/yield are partial and uncalibrated and the shipped driver is not reliably profitable.
- A disciplined price-locker can complete the whole loop and move cash/NAV, but cannot show a positive year within the current economics; the fixed household/rent/yield calibration is external data plus a product decision, not a tool-plumbing fix. This is the same blocker recorded across the v2/v3 cross-persona audits.
- Advisory residuals that shave value but do not block a profitable year if calibration landed: dead fee-band helpers / under-charged min-price and deferred-pay terms (CDM-12), no price-forecast grading (CDM-13), seller shortfall invisible to notices (CDM-14), marketing levers off the fresh opportunity slice (CDM-15), force-majeure fictional delivery (CDM-16), cancel-without-default-markers (CDM-18).

## Exact fixes

1. Land external fixed-cost/yield calibration and a profitability floor in `scripts/check-reference-year.ts` before claiming a profitable playable season (CDM-11). No local constant change is defensible; see `lat.md/validity-evidence.md#Baselines`.
2. Keep every settlement path above (and the shared `futuresSettlementEntries`/`settleDueForwardContracts`/`optionSettlementCashFlowCents` helpers) under `assertLedgerBalanced` + `assertStateInvariants` regression tests — the money plumbing is correct and must not regress while calibration work proceeds.
3. Close the medium/low findings in stages 2–6 (CDM-12/13/14/15/16/17/18) so the price-locking edge is fully discoverable and accurately priced; they are locally implementable and do not require external data.

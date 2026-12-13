# Stage 12 - Profit, invariants and repeatability

Verdict: **Not verifiable** (economic); technical support **partial** (source-verified).

## Claim under test

Reconcile a fixed-seed 365-day year through construction, stocking and lay-up labour, storm/flood damage, repair and protection, capacity loss, condition-driven resale and insurance settlement. Repeat a second year to prove condition, storm memory and capacity failure are durable; prove guard paths fail safely. Confirm structures, housed head, stored machines and receivables survive the next tick and year boundary.

## Evidence

| Element | Evidence | Class |
|---|---|---|
| Tick/year boundary | `src/farmbench/engine/tick.ts#runTick` (87); structure condition, storm stamps, lay-up years and flood protection dates persist | source-verified |
| Observation | `buildObservation` (`observe.ts` 3336); structure/status tools | source-verified |
| Ledger once | `postLedgerEntry` (`ledger.ts` 147); sale/repair/lay-up each post once | source-verified |
| Scoring | `scoreFarmRun` (`scoring.ts` 1320); structures 454-490/826; machinery NAV; inventory | source-verified |
| Invariants | `assertStateInvariants` (`state/invariants.ts` 121); housing invariants | source-verified |
| Guard paths | overstock, storm, flood, failed barn, in-use sale | source-verified |
| Second year | Structural: condition, storm damage, lay-up year, protection dates | source-verified |
| Profitability | No run executed (seed `bs-audit-2026`, ruleset `standard`, 365 recorded only) | not verified |

## Economics (source-derived)

- Opening assets: 4,500,000c combined NAV. Sale at condition 70 nets ~4,335,000c (3% + 15,000c each).
- Barn housing supports head capacity at 50 sq ft/head (2,000 sq ft -> 40 head); the failed-barn loss of 20 head is half that capacity.
- The shed holds `3000 / SHED_SQ_FT_PER_IMPLEMENT` implements; each lay-up costs 8,500c.
- Storm repair cost = condition gain x basis (up to 40% per event), and flood protection is a flat 25,000c sandbagging cost when no active flood.
- **Not established** without a played season with livestock margins.

## Notes

- Technical and economic results are reported separately; no reference or seed-1 profitability is assumed.

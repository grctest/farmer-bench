# Stage 12 - Profit, invariants and repeatability

Verdict: **Not verifiable** (economic); technical support **partial** (source-verified).

## Claim under test

Reconcile a fixed-seed 365-day year through acquisition/hire, lead, fuel, operator hours, switch hours, service, parts, storm damage and an 18% soybean mismatch against graded corn/sorghum sales; repeat a second season; prove guards fail safely; confirm the header, its loss history and its receivable survive the next tick and year boundary.

## Evidence

| Element | Evidence | Class |
|---|---|---|
| Tick/year boundary | `src/farmbench/engine/tick.ts#runTick` (87); year-indexed lay-up, lease expiry and condition writes | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` (3336) via `observe-alerts.ts` | source-verified |
| Ledger once | `src/farmbench/engine/ledger.ts#postLedgerEntry` (147) with once-key guards for repair/auction/storm/fire/leaks | source-verified |
| Scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` (1320); machinery NAV at `resaleValueCents` (814) | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (121) | source-verified |
| Guard paths | wet field pause, soybean refusal, grounded header refusal, full bin refusal | source-verified |
| Second season | Structural: persisted condition/hours/resale, lay-up year, lease expiry | source-verified |
| Profitability | No run executed (seed `ch8-audit-2026`, ruleset `standard`, 365 days recorded only) | not verified |

## Economics (source-derived)

- New 2,200,000c (used 1,155,000c; lease 49,500c/month) against corn/sorghum gross margins.
- Field rate: `6.1 m * 8 kph = 12.06 ac/h`; at `baseEfficiency 0.8` about 9.65 ac/h before field-shape losses.
- The opening 40-acre lease is far below one season's header capacity; profitability depends on expansion or custom work, neither simulated. **Not established.**

## Notes

- Technical support and economic viability are reported separately; no reference or seed-1 profitability is assumed.

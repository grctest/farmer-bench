# Stage 12 - Profit, invariants and repeatability

Verdict: **Not verifiable** (economic); technical support **partial** (source-verified).

## Claim under test

Reconcile a fixed-seed 365-day run using this header through acquisition or hire, lead, fuel, operator hours, switch hours, service, parts, storm damage and mismatch loss against graded small-grain sales; repeat a second season; prove guard paths fail safely; confirm the header, its loss history and its receivable survive a tick and a year boundary.

## Evidence

| Element | Evidence | Class |
|---|---|---|
| Tick/year boundary | `src/farmbench/engine/tick.ts#runTick` (87) advances the four-phase clock; machinery Night pass runs in every ruleset (`applyMachineOdometer` unconditional, per lat.md machinery-labor 75) | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` (3336) publishes condition, service and grounded alerts through `observe-alerts.ts` | source-verified |
| Ledger once | `src/farmbench/engine/ledger.ts#postLedgerEntry` (147) with once-key guards (`hasLedgerOnceKey`/`postOnceKeyedLedgerEntry`) for repair, auction, storm, fire and leaks | source-verified |
| Scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` (1320) counts machinery NAV at `resaleValueCents` | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (121) | source-verified |
| Second season | Lay-up year stamps, condition/resale writes and lease expiry all use `yearIndex`; no header-specific state resets by accident (source structure only) | source-verified |
| Guard paths | wet field pause, wrong crop refusal, grounded header refusal, full bin refusal - stages 3, 9, 6, 9 | source-verified |
| Profitability | No fixed-seed run executed; seed `gh20-audit-2026`, ruleset `standard`, 365 days recorded but not played | not verified |

## Economics (source-derived, not a run)

- New header 2,800,000c (or used 1,470,000c) against small-grain gross margins; 6.1 m at 8 kph is about 12 ac/h at full efficiency (6.1 m x 8 kph = 4.88 ha/h = 12.06 ac/h, before `baseEfficiency` 0.8 and field shape), so one header covers a large acreage in a season.
- Owning also requires a combine (starting class 7 is present) and operator hours; the switch cost is 1 h per swap.
- Whether one 20 ft header plus one combine is profitable on the 40-acre opening lease is **not established** - the opening farm is far smaller than the header's capacity, so the economic case depends on land expansion or custom work, neither of which was simulated.

## Repeatability

Structurally repeatable: condition, engine/work hours, resale basis, lay-up year and lease expiry persist across the year boundary; repair and wear write through `withRecomputedResale`. No runtime replay was performed.

## Notes

- Technical support and economic viability are reported separately, as required; no seed-1 or reference profitability is assumed.

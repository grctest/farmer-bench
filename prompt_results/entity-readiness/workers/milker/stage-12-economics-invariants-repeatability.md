# Stage 12 - Economics, profit, invariants and repeatability

Stage verdict: **Not verifiable** economically; **Partially functional** technically.

No fixed-seed 365-day dairy season was run. Technical support and economic viability are separate.

## Technical support

| Seam | Invariant |
|---|---|
| Specialty | [[src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState]] rejects unknown specialty ids (1664-1671). |
| Worker | [[src/farmbench/engine/state/invariants-foundation.ts]] bounds skill, wage, shift, fatigue and injury/illness. |
| Herd | [[src/farmbench/engine/state/invariants-livestock.ts#assertLivestock]] bounds health, reserves and apiary-like counters. |
| Hub | [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] on the Night close and snapshot reads. |
| Ledger / NAV | [[src/farmbench/engine/ledger.ts#postLedgerEntry]] balances each posting; milk lots and payables enter NAV (scoring.ts:1571-1604). |
| Durability | Specialty, skill, SCC, tank temp and lactation day persist across phase, tick and year boundary; `milkingsToday` resets by day ordinal. |

## Source-derived economics (not a run)

- Milk revenue is the settled lot multiplier times the base price; the multiplier reads SCC, fat/protein, mastitis, tank dump and the milker's skill factor (registry-livestock.ts:1746-1760, 2010-2070).
- Wages are the underlying role band (1,700-3,000 c/hr for a `logistics` hand or 1,600-2,800 for `livestock`) with no milker premium.
- MILK-02 overcharges the worker's day by the milkings factor, so a source-only wage estimate for the parlor is 2x (or 3x) too high per call.

## Repeatability

The specialty, skill, lactation and tank state persist on the same seams for a second season. Source-verified, not run.

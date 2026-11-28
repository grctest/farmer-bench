# Stage 10 — Byproducts and manure

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No current finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| ~1 kg manure/head/day | `catalog/data/animals/animals.json:77-94`, `engine/grazing.ts:120` | source-verified |
| Manure accumulates via `advanceHerdForTick` | `engine/livestock-tick.ts` | source-verified |
| Nutrient content / land application / setback | `engine/manure-application.ts`, `engine/nutrient-recommendations.ts` | source-verified |
| Paddock-rest deposition distinct from saleable store | `engine/grazing.ts`, `engine/manure-storage.ts` | source-verified |

## Full trace

- **Public tool/schema:** `apply_manure`/`sell_manure` (nutrient domain); `get_herd_status` exposes `manureKg`.
- **Registration/availability:** requires a herd and a nutrient plan/setback clearance.
- **Handler:** `advanceHerdForTick` accumulates `manureKg`; `manure-application.ts` credits N/P/K to land once with setbacks.
- **Engine mutation:** herd `manureKg` grows with head; land application debits store and credits field, not both ways.
- **Scheduler/Night:** nightly accumulation in `runTick` (`engine/tick.ts:80`).
- **Persisted state/invariants:** `manureKg`, field nutrient ledger; non-negative manure in `state/invariants.ts:104`.
- **Observation/alert:** store capacity/setback alerts in `engine/observe-alerts.ts`.
- **Ledger/NAV:** sale posts cash once; on-farm store counts in NAV.
- **Exact symbols:** `advanceHerdForTick` `livestock-tick.ts`; `applyManure` `manure-application.ts`; `assertStateInvariants` `state/invariants.ts:104`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Manure accumulates and can be land-applied/sold with nutrient content (pass at source). Setback/capacity respected (pass). Deposition distinct from saleable store (pass). Fixed-seed persistence across phase boundary not runtime-probed.

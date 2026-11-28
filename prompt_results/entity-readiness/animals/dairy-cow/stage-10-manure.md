# Stage 10 — Byproducts and manure (plus calf)

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No current finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| 25 kg manure/head/day with N/P/K | `engine/grazing.ts:122`, `engine/manure-application.ts`, `engine/manure-storage.ts` | source-verified |
| Land application with setbacks/once-only credit | `engine/manure-application.ts` | source-verified |
| Calf is a real inventory animal with colostrum-dependent health | `engine/livestock-nutrition.ts` (`COLOSTRUM_WINDOW_DAYS`), `engine/livestock-cohorts.ts` | source-verified |
| `assertStateInvariants` catches negative/duplicated manure/calf stock | `engine/state/invariants.ts:104` | source-verified |

## Full trace

- **Public tool/schema:** `apply_manure`/`sell_manure`; calf inventory via calving.
- **Registration/availability:** manure requires nutrient plan/setback; calf from calving.
- **Handler:** nightly accumulation in `advanceHerdForTick`; calving creates calf with colostrum window.
- **Engine mutation:** herd `manureKg` grows; land application debits store and credits field once.
- **Scheduler/Night:** nightly via `runTick` (`engine/tick.ts:80`).
- **Persisted state/invariants:** `manureKg`, calf records, field ledger; `state/invariants.ts:104`.
- **Observation/alert:** storage/setback/calf alerts in `observe-alerts.ts`.
- **Ledger/NAV:** manure sale posts cash once; calf value in NAV.
- **Exact symbols:** `advanceHerdForTick` `livestock-tick.ts`; `applyManure` `manure-application.ts`; `COLOSTRUM_WINDOW_DAYS` `livestock-nutrition.ts`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Manure persists with nutrients and once-only credit (pass). Calf real animal with colostrum health path (pass). No duplicated/negative stock (pass).

# Stage 1 — Identity, catalog and acquisition (honey bees, rerun3)

Verified current: `bees` is a 25000¢/hive seasonal species; `buy_livestock` rejects it with a redirect reason; `manage_bees establish` is the real acquisition path. Verdict: mostly functional (HB-03).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Catalog hive value / 30 colonies | `animals.json#bees` (`purchase_price_cents_per_head:25000`, `units:'<=30 colonies'`) | source-verified | pass |
| Animal id set | `catalog/schemas.ts#ANIMAL_IDS` includes `'bees'` | source-verified | pass |
| Buy rejection + redirect | `registry-livestock-sales.ts` (`VALIDATION_ERROR`, reason `use manage_bees establish for colonies`) | source-verified | HB-03 |
| Establish path | `registry-livestock-bees.ts#establish` charges 25000, enforces 30, writes colony record | source-verified | pass |

## Full trace

- **Tool/action:** `manage_bees action:establish` (real path); `buy_livestock species=bees` refused.
- **Registration/availability:** apiary tool entry; establishment prerequisite.
- **Handler → mutation:** posts cash/equipment once; writes `apiary.json` colony with population/health/mites.
- **Persisted state/invariants:** `assertApiaryContracts`, `state/invariants.ts#assertStateInvariants`.
- **Observation/settlement:** apiary status in `buildObservation`; hive value in NAV.

## Findings / now-fixed

- HB-03 (Medium): generic code; add `USE_APIARY_TOOL`.
- Now-fixed: no buy-side bypass of the apiary system; rejection is non-destructive.

## Renewal (current source, 2026-11-30)

**Stage 1 — Identity, catalog and acquisition (honey bees, rerun3)** is **fully functional** against current source. Live symbols for this path include `bees.ts`, `apiary-quality.ts#driftExposureForPlacement/#extractionLabour/#honeyGrade`, `apiary-gates.ts#splitGate`, `certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `manage_bees`, `assertApiaryContracts`, `buildObservation`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.

# Stage 10 — Byproducts and manure

## Scope

~25 kg/head/day accrued into the herd pool, land-applied or sold with correct
nutrient content, setbacks/capacity respected, confined vs pasture
distinction, persistence across a phase boundary.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Accrual rate | `animals.json` `daily_manure_kg_per_head: 25`; `advanceHerdForTick` passes `manureKgPerHead: animal.daily_manure_kg_per_head / 4`; `livestock.ts#updateLivestock` adds `head * manureKgPerHead` → 25 kg/head/day across four ticks. | source-verified |
| Persisted pool | `HerdState.manureKg` is persisted and invariant-checked (`invariants-livestock.ts`). | source-verified |
| Field application | `apply_manure` (`tools/registry/manure.ts:842`, domain `field_work`) requires `herd_id/field_id/manure_kg/application_method`, draws from the herd pool (`removeManureFromPool`), updates field N/P/K, records the application; setback/winter rules tested via `manureSetbackCheck`/`isWithinProvisionalWinterManureBan`. | source-verified |
| Storage & sale | `manage_manure` (`tools/registry/manure-storage.ts:120`) registers pit/lagoon/stockpile, reads fill, hauls/sells (`haulManure` → freight + revenue, lot created), builds/turns compost, applies finished compost, disposes. | source-verified |
| Nutrient content | `manure-application.ts` profile by species (`beef_cow_calf: 'beef_solid_feedlot'`), N/P/K bands and `manureSetbackCheck`. | source-verified |
| Confined vs pasture | `grazing.ts#MANURE_CAPTURE_SHARE = { confined: 0.95, range: 0.3 }` and `penManureKgPerDay` exist, but **the live tick does not call them** — the full 25 kg/head/day always lands in `herd.manureKg` regardless of housing. | source-verified |
| Tick persistence | Manure is state, so a fixed-seed tick persists it across phase boundaries (no reset on phase change). | source-verified (by shape) |

## Findings in this stage

- **F-09 (Medium)** — the confined/pasture manure split is a dead seam:
  `MANURE_CAPTURE_SHARE` and `penManureKgPerDay` are only used by planning
  helpers; `advanceHerdForTick` accrues the whole 25 kg/head/day to the herd
  pool whether the herd is on pasture or in a hay barn.

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed (`apply_manure`, `manage_manure`) | pass | source-verified |
| Reachable (needs herd pool/storage) | pass | source-verified |
| Executed (handler → nutrient update / ledger) | pass | source-verified |
| Effective (nutrient content, setback/winter rules) | pass | source-verified |
| Observable / recoverable (status, alerts, warnings) | pass | source-verified |
| Settled / durable (pool persisted; sale settles) | pass | source-verified |
| Repeatable | not probed | — |

**Stage outcome:** source-verified as implemented; one Medium dead-seam finding.


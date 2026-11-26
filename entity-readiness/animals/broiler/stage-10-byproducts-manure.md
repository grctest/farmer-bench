# Stage 10 — Byproducts and manure

**Stage verdict:** Partially functional. Manure accrues from the tick and is land-applied with setback/nutrient accounting; a second storage-side flow sells manure, but the two flows are independent and can diverge.

## What the stage must do

~0.03 kg manure/broiler/day accumulates via `advanceHerdForTick`; it can be land-applied or sold with correct nutrient content; spreading respects setback/capacity rules; bedding and manure stay distinct flows; a fixed-seed tick persists the quantity across a phase boundary.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| 0.03 kg/head/day catalog rate | `animals.json:33`; `calibrated-livestock.ts:66` | committed-artifact, source-verified |
| Tick accrues `manureKg` per head per tick (`/4`) | `livestock-tick.ts:1066,1087`; `livestock.ts:294` | source-verified |
| `apply_manure` draws from `herd.manureKg`, nutrients + setbacks | `tools/registry/manure.ts:175-643`; `manure-application.ts:59,90,106-107` | source-verified |
| Storage Night fills from a *separate* `dailyManureKg` | `manure-storage.ts:266-305` | source-verified (drift) |
| `manage_manure action:sell` sells storage tons at catalog 2¢/kg | `tools/registry/manure-storage.ts:98-119`; `products/livestock.json:193-205` | source-verified |
| Bedding tracked in `care.lastBeddingDay` / `speciesDetail.litterConditionPct` distinct from `manureKg` | `care.ts:327-329`; `species-husbandry.ts:202-208` | source-verified |
| Runtime quantity persistence across phase boundary | not re-probed | not re-probed |

## Full trace

**Public tool / action + schema.** `apply_manure` (`tools/registry/manure.ts:647-657`), domain `field_work`, accepts `herdId`, `fieldId`, `manureKg`, `applicationMethod`, optional `hoursToIncorporation`, `waterClass`, setback flags, `snowCoverCm`, `groundFrozen`. `manage_manure` (`tools/registry/manure-storage.ts:30`) with actions `pile`, `turn`, `haul`, `sell`, `status`. `sell_bulk_lot` (manure.ts:659) sells kg inventory lots. Schemas generated; aliases `herd_id`, `field_id`, `manure_kg` admitted.

**Registration / availability predicate.** `apply_manure` and `manage_manure` each registered once; `apply_manure` requires an existing herd (`manure.ts:188-191`); `manage_manure` operations require a storage facility (`manure-storage.ts:298-299` → no-op otherwise). Provider-visible, not placeholders.

**Handler.** `applyManure` (manure.ts:175-643) validates `manureKg ≤ herd.manureKg` (`:215-220`), derives animal units from herd + catalog (`:285`), checks winter/setback rules (`manureSetbackCheck`, `manureWinterSpreadAssessment`), computes nutrients (`calculateManureNutrients`, `poultry_dry_litter` profile for broiler), applies soil N/P/K (`applyNutrients`), records a compliance application, and deducts `herd.manureKg` (`:604-606`). `manage_manure sell` calls `haulManure` with catalog price.

**Engine mutation.** `herd.manureKg += head × 0.03/4` each tick (`livestock.ts:294`); `apply_manure` subtracts from the same field. Storage facilities fill at Night from `dailyManureKg` (head × calibrated 0.03/day) and draw down by `appliedTodayKg`; compost cures.

**Scheduler / Night caller.** `advanceManureStorageNight` is a Night pass (need wiring confirm via finance/night composition; `manure-storage.ts:293`). The `herd.manureKg` accumulation is in the livestock tick (four phases/day), not Night-only. `apply_manure` is synchronous.

**Persisted state + invariants.** `herd.manureKg` ≥ 0 (`invariants-livestock.ts:265-273`); application records validated by `validateManureApplicationRecordUnits` and `manure-invariants.ts:50-51`; facility level/capacity bounded. Integer/finite checks throughout.

**Observation / alert.** `manureManagementStatus`, `manureAlerts` (manure-storage.ts:93-95); `get_manure_status` via tool entries; winter-spread/setback notices. `herdDecisionProjection` does not expose `manureKg` directly.

**Ledger / NAV settlement.** `apply_manure` is free-will with fines for unsafe spreading; `manage_manure sell` posts `{cash debit, other_income credit}` at catalog 2¢/kg (`manure-storage.ts:103-130`). No manure NAV bucket is scored; value realized only at sale.

**Exact source symbols.** `advanceHerdForTick` `livestock-tick.ts:536` (manure at `:1087`); `updateLivestock` `livestock.ts:175,294`; `applyManure` `tools/registry/manure.ts:175`; `advanceManureStorageNight` `manure-storage.ts:293`; `MANURE_PROFILES` `manure-application.ts`. All `source-verified`.

## Gate detail

- **Exposed / Reachable / Executed / Effective (per herd):** pass — accrual, land application, nutrients and setbacks are live.
- **Observable:** partial — storage status available, herd manure not surfaced in observation.
- **Settled/durable:** pass for each flow; **partial** overall — two independent manure ledgers can diverge (BR-11).
- **Repeatable/economical:** pass (source); runtime persistence across a phase boundary not re-probed.

## Findings touching this stage

BR-11 (Medium). See `findings-and-fixes.md`.

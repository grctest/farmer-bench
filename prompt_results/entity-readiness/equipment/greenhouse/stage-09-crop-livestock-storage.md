# Stage 9 — Interaction with crops, livestock and storage

**Stage verdict: Partially functional.** Beneficial releases do change persisted pest pressure on the crop through the crop-aware suppression helpers, disease factor lowers crop quality at settlement, transplant batches become real planting work orders, and graded postharvest lots price from source truth. But scouting is observation-only (GH-04), the beneficial tool has no active-crop/species gate (GH-03), `binEntryAllowed` is a personnel-safety gate rather than a produce gate (GH-13), and the transplant bonus can bank on a proposed order (GH-09).

Evidence class: **source-verified** unless noted.

## Evidence matrix

| Claim / mechanism | Exact symbol | Evidence | Gate |
|---|---|---|---|
| Scout produces pest/disease observation | `scoutGreenhouse` noisy sticky count (`greenhouse-climate.ts:292-300`); status read (`greenhouse.ts:86-91`) | source-verified | Observable (GH-04) |
| Beneficial changes persisted pest pressure | `releaseBeneficials` writes `field.beneficials` (`beneficials.ts:103-117`); `beneficialSuppression` (`:192-218`); `cropRelevantBeneficialSuppression` (`:177-189`); consumed by `agronomy.ts#fieldPestSuppression` (`:328-339`, `:989-993`) | source-verified | Effective |
| Disease lowers harvest grade/quality | `greenhouseDiseaseFactor` in `fieldPestQuality` args (`agronomy.ts:995-1000`) | source-verified | Effective |
| Storage intake gated | `storage-logistics.ts#storageCapacityAvailable` (`:229`), `#storedQuantityInStructure` (`:239`), used at `tools/registry/storage.ts:711,717,1128,1156` | source-verified | Reachable |
| `binEntryAllowed` is a safety gate | `drying.ts#binEntryAllowed` (`:740-755`): oxygen/crusting/harness/standby | source-verified | Scope drift (GH-13) |
| Transplants become real field stands | `plant_transplants` creates `createPlantingWorkOrder` (`crop-animal-expansion.ts:683-691`) then consumes batch (`:693`) | source-verified | Executed (GH-09) |
| No duplicated lots | `useTransplantBatch` removes the batch (`transplants.ts:234-239`); planting settlement creates one stand via `crop-completion.ts` | source-verified | Settled |
| Postharvest/direct pay graded truth | `postharvest.ts#processHarvestLot` mints `*-GRADED` lot valued from source lot (`postharvest.ts:358-377`); `market-sale-paths.ts#settledLotPriceCents` (`:108`), `GRADE_DISCOUNTS` (`:22`), callers ignore supplied prices | source-verified | Effective, Settled |
| Beneficial no crop/species validation | `greenhouse.ts:96-99`; `beneficials.ts#cropRelevantPestIds` unused here | source-verified | Effective (GH-03) |

## Full trace

- **Public tool/action + exact schema:** `manage_greenhouse action=scout|beneficials` (`greenhouse.ts:79-117`), `raise_transplants`/`plant_transplants` (`crop-animal-expansion.ts:632,667`), `process_harvest` / postharvest tools, `sell_spot`/`sell_direct` with sale-price keys listed as ignored (`structures.ts:10-19` analogue; market paths).
- **Registration / availability predicate:** `manage_greenhouse` phase `M/A/E`; `raise_transplants` requires a nursery/greenhouse structure (`transplants.ts:117-121`); sale paths gated by lot/capacity.
- **Handler:** `greenhouse.ts:79-117`; `crop-animal-expansion.ts:638-710`; postharvest/sale handlers price from lot truth.
- **Engine mutation:** `scoutGreenhouse` writes `stickyCount`; `releaseBeneficials` writes `field.beneficials` and posts cash; `useTransplantBatch` banks `transplantBonusPct` and removes the batch; `processHarvestLot` consumes a raw lot and mints a graded lot with trimmed quantity and premium value (`postharvest.ts:338-391`).
- **Scheduler/Night caller:** planting work order executes through `createSchedulerSystem`/`applyCropWorkOrderCompletion`; beneficial suppression is consumed by the nightly agronomy quality pass (`agronomy.ts:989-1000`); postharvest capacity is per-day state (`postharvest.ts:330-339`).
- **Persisted state + invariants:** field `beneficials` and `transplantBonusPct`; `extendedSystems.transplants` batches validated (`invariants-extra.ts:137-150`); graded lots are ordinary inventory lots with `grade`.
- **Observation/alert:** transplant window alerts (`transplants.ts:245-270`) surfaced via `manage_greenhouse status`; sticky count in status; storage capacity visible in storage tools.
- **Ledger/NAV settlement:** scout `utilities/cash`, beneficials `crop_protection/cash`, postharvest `labor/utilities/cash` (`postharvest.ts:392-400`), sales price lots from `settledLotPriceCents` and post cash/crop-sales once; graded lot value carries into NAV inventory bucket.

## Seven gates

Exposed **pass**. Reachable **pass**. Executed **pass**. Effective **partial** (beneficial + disease real; scout advisory GH-04; no crop gate GH-03). Observable **pass** for status, **partial** for observation (GH-06). Settled **pass** (graded truth). Repeatable **partial** (GH-09 bonus on proposed order).

Top findings: **GH-03 (High)**, **GH-04 (Medium)**, **GH-09 (Medium)**, **GH-13 (Low)**.

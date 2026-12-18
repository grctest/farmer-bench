# Findings and fixes — The field cultivator (15 ft) (`field_cultivator_15ft`)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario. All claims are source-verified from current `src/`; no runtime probe was performed.

## Open findings

| ID | Severity | Status | Title |
|---|---|---|---|
| FC-USED-NAV | Medium | Open | Used purchase mints NAV ~58.6% below its 630,000¢ price |

No Critical or High findings. No Low findings.

## FC-USED-NAV — Used purchase mints NAV ~58.6% below its price

**Severity:** Medium
**Status:** Open (historical lead FC-USED-NAV / prompt-note "USED-BASIS")
**Evidence class:** source-verified arithmetic over current source.

**Claim.** A used `field_cultivator_15ft` costs 630,000¢ but is minted at `condition: 58`, `engineHours: 2000` with a full-condition basis equal to the **new** price 1,200,000¢. The minted resale is computed by `realisticResaleValueCents` = `appraisalResaleCents({ appraisalCents: 1,200,000 × 0.58 = 696,000; engineHours: 2000 → wear 0.40; ageYears: floor(2000/1000)=2 → aging 0.10; haircutPct: 0.25 })` = 696,000 × (1 − 0.40 − 0.10) × 0.75 = **261,000¢**. The agent pays 630,000¢ and immediately carries ~261,000¢ of NAV — an instant ~369,000¢ (58.6%) NAV drag. Both sale outlets (`sell_machine` → `machineSaleQuoteCents`, and `auctionRealisedGrossCents` over the same basis) reproduce the ~261,000¢ figure, so no disposition recovers the price. Because the cultivator is in the starting fleet, the only way to reach a used buy is to sell the fleet unit first; the path is reachable.

**What is already fixed (do not re-report):** the prior "double haircut / condition-only multiple" inconsistency is resolved — the buy handler now mints used resale through the same `realisticResaleValueCents` helper the sale quote uses, so an immediate flip does not double-haircut. The remaining defect is the economic mismatch between the 630,000¢ catalog used price and the ~261,000¢ realistic resale basis at mint.

**Exact file/symbol fix.** `src/farmbench/tools/registry/machinery.ts#buy_machine` (used-unit mint, ~L1162–1196). Change the used mint so the carried NAV reconciles to the purchase price: stamp `fullConditionValueCents` for a used unit from the **used** price divided out by its condition (i.e. `round(usedPrice / (USED_MACHINE_CONDITION/100))`), or otherwise route the used mint through a published helper that sets `resaleValueCents ≈ usedPrice` at acquisition and applies hours/age depreciation only from that point. Keep `withRecomputedResale`/`realisticResaleValueCents` as the single condition-write authority thereafter so later wear/repair still recompute resale without compounding. If the 630,000¢ used price is intended to be a deliberate overpay (transaction friction), then instead publish that band explicitly in `get_machinery_status`/`get_advice` so the agent can see that buying used is NAV-destructive before committing. Secondary authority if the basis change belongs centrally: `src/farmbench/engine/machinery.ts#realisticResaleValueCents` / `#assetFullConditionValueCents`.

**Regression scenarios.**
- **Positive:** Buy a used `field_cultivator_15ft` at 630,000¢ and immediately sell it through `sell_machine`; the opening NAV delta must equal (sale quote − price paid) exactly once with no unexplained ~58% drop, and a new-vs-used NAV comparison must show only the published used discount.
- **Negative:** A used purchase followed by immediate sale must not realize less than the published condition/hours basis applied to the **paid** price; if an overpay is intended, the pre-purchase status/advice must disclose the loss band so no reasonable agent is misled.

## Resolved since prior audit

These were open in the earlier pack or flagged in the prompt's "Current implementation notes"; current source resolves them. They are historical leads only and are **not** re-reported as open.

| ID / note | Prior claim | Current source resolution | Evidence |
|---|---|---|---|
| COMMON-01 / FC-DUP-BUY | A second buy of a starting-fleet equipment id is not refused (starting-fleet short-circuit) | `duplicateEquipmentAcquisition` now refuses **any** existing `equipmentId` with `DUPLICATE_EQUIPMENT` + `sell_machine` | `src/farmbench/tools/registry/machinery.ts#duplicateEquipmentAcquisition` (~L593), used ~L963 |
| Prompt note: six-night cold-exposure cap absent / FC-COLD-CAP | Cold-exposure condition loss uncapped | `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` is live in `applyMachineColdExposure` (returns unchanged once `exposureCount >= cap`) | `machinery.ts` (~L1608); `machinery-system.ts#applyMachineColdExposure` (~L2639-2643) |
| Prior stage-4 finding | Depth-gauge / tyre-calibration consequence advertised but unwired | `cultivator_depth` is a `CALIBRATION_KIND` (365 d); overdue coarsens seedbed (×0.8) and raises fuel (+3%); notice names `calibrate_equipment`; tyres uplift live via `regimeFuelUplift` | `calibration.ts#CALIBRATION_KINDS/#CULTIVATOR_DEPTH_FUEL_UPLIFT_PCT`; `crop-operations.ts#CULTIVATOR_DEPTH_SEEDBED_FACTOR`; `machinery-system.ts#applyCalibrationConsequences/#regimeFuelUplift` |
| COMMON-06 | `recommendationId` absent from closed `buy_machine` schema | fallback keys admit `recommendationId` with snake alias normalized | `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` (~L1366) |
| COMMON-08 | Lay-up was a silent Night no-op | `lay_up_machine` provider-visible with explicit `NO_COVERED_STORAGE`/`SHED_FAILED` codes and one 8,500¢ posting; Night path also posts once and is guarded | `machinery-logistics.ts#lay_up_machine`; `machinery-system.ts#applyMachineLayUp/#layUpProtectionActive` |
| Invariants only at effect/tick boundaries | invariant assertion not on post-invoke state | dispatcher runs `assertStateInvariants` on post-invoke state | `src/farmbench/runner/dispatcher.ts#invokeToolCore` (~L1620) |
| F-EQ-02 | Odometer live only in realism ruleset | `applyMachineOdometer` runs in unconditional Night pass in every ruleset | `machinery-system.ts#applyMachineOdometer` (~L2361, called ~L671) |
| CAP-OBS | Working width / acres-per-hour absent from status | `get_machinery_status` publishes `workingWidthM`, `workingSpeedKph`, `acresPerHour` | `machinery.ts#machineryToolEntries` (~L685-687) |

Back to the [index](README.md).

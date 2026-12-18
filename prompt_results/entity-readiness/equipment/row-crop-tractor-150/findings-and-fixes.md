# Findings and fixes - The row-crop tractor (150 hp) (row_crop_tractor_150)

Ranked Critical / High / Medium / Low. Every finding names the exact source authority to change and a paired positive/negative regression scenario. All findings are **source-verified** from the current `src/`; no runtime probe was performed.

| ID | Severity | Status | Title |
|---|---|---|---|
| RT1-USED-NAV | Medium | Open | Used purchase mints a NAV basis ~59% below the price paid |
| RT1-TIER-QUAL | Medium | Open | T2 acquisition hidden prerequisite; `operatorQualifiedTiers` has no writer |
| RT1-AUTO-LAYUP | Medium | Open | Night lay-up is unconditional; the explicit `lay_up_machine` request branch is dead |
| RT1-SPEED-SCOPE | Low | Open | Catalog 30 kph rating governs switch travel only, not field pace |
| RT1-AUCTION-LOG | Low | Open | `list_machine_auction` description misstates when the 7,500¢ fee posts |

No Critical or High finding was found in current source: no harness-crash path, state-corruption path or money-mint path was identified for this entity.

## Resolved since prior audit (source-verified, do not re-report as open)

- **COMMON-06** - `recommendationId` is read by `buy_machine` (`src/farmbench/tools/registry/machinery.ts:999`) and admitted by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`. Resolved.
- **COMMON-08** - `lay_up_machine` is a provider-visible tool with explicit `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL` codes and one 8,500¢ ledger line (`src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`). Resolved. The open RT1-AUTO-LAYUP below is a different, Night-side drift.
- **"Invariants only at effect/tick boundaries"** - `assertStateInvariants(nextState)` runs post-invoke from `src/farmbench/runner/dispatcher.ts:1620`. Resolved.
- **F-EQ-02 (odometer realism-only)** - `applyMachineOdometer` runs in the unconditional per-tick pass (`src/farmbench/engine/machinery-system.ts:671`, function at 2361). Resolved.
- **Caller-price / double-NAV / unwired lay-up / missing-auction-fee claims** - acquisition prices are state/catalog-derived; lay-up cost and auction fee are engine-derived; the 7,500¢ fee posts once at failed settlement (`src/farmbench/tools/registry/machinery-auction.ts:234-266`). Resolved.
- **RT1-02 (cold-wear constant)** - published as `COLD_WEAR_MULTIPLIER = 4` and consumed at `src/farmbench/engine/machinery-system.ts:439`. Resolved.
- **RT1-03 (no annual cold-exposure cap)** - **now resolved in current source**: `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (`src/farmbench/engine/machinery.ts:1609`) is applied in `applyMachineColdExposure` (`src/farmbench/engine/machinery-system.ts:2643`: `if (exposureCount >= MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP) return machine`). The prompt's "Current implementation notes" still list this as Medium; that note is stale relative to the source. An unstored machine now loses condition on at most six charged nights per machine-year, with the per-night loss decaying as `1/(1+0.25n)`.
- **RT1-CAL-SCOPE (calibration covers only twelve kinds)** - the paired-planter overdue debit now changes a persisted stand through `planterSeedErrorPct`/`unevenEmergencePenaltyPct` at `src/farmbench/engine/crop-completion.ts:931-960`, and a bare tractor's `tyres` calibration changes real fuel burn via `calibrationFuelUpliftPct` in `src/farmbench/engine/machinery-system.ts:988-996`. The twelve-kind closure is by design (a planter routine belongs to the planter, not the tractor). Resolved as an open defect.

## RT1-USED-NAV - Used purchase mints a NAV basis ~59% below the price paid

**Severity:** Medium
**Status:** Open

**Claim.** Buying the used unit at 3,675,000¢ stamps `fullConditionValueCents = equipment.purchase_price_cents` (7,000,000¢), condition 58, 2,000 engine hours, and `resaleValueCents = realisticResaleValueCents(...)`. Applying `appraisalResaleCents` (wear `min(0.6, 2000/5000)=0.4`, age `min(0.4, 2*0.05)=0.1`, haircut 0.25) gives 7,000,000×0.58×0.5×0.75 = **1,522,500¢** of machinery NAV on a 3,675,000¢ purchase — roughly 2,152,500¢ (58.6%) of paid value never appears as an asset. The cash and `equipment` ledger legs post once at the full price, so the balance sheet loses the difference at acquisition with no explicit expense line.

**Evidence.** Source-verified arithmetic over `src/farmbench/tools/registry/machinery.ts:1162-1196` (`fullConditionBasisCents = used ? equipment.purchase_price_cents : costCents`), `src/farmbench/engine/machinery.ts#realisticResaleValueCents:580` and `#resaleValueAtCondition:506`, `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents:122`, and `src/farmbench/engine/scoring.ts:780` (machinery NAV = sum of `resaleValueCents`). Historical: the prior RT1-01 recorded the same ~1,522,500¢ basis.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (or the used-mint block in `src/farmbench/tools/registry/machinery.ts:1162-1196`): stamp the used unit's full-condition basis from the used price actually paid (`costCents`) rather than the new `purchase_price_cents`, or post the appraisal shortfall as an explicit one-time depreciation/expense line so NAV reconciles to cash. Keep `withRecomputedResale` as the sole condition/resale writer.

**Regression scenarios.**
- Positive: buy a used `row_crop_tractor_150` at 3,675,000¢ and check that machinery NAV plus any explicit acquisition-cost expense equals the cash/equipment posted, with no unexplained 2.1M¢ drop; an immediate `sell_machine` quotes from the same basis with one haircut.
- Negative: a used purchase followed by an immediate sale must not realize a second haircut, and the NAV delta must equal (sale quote − price paid) exactly once; a caller-supplied price must remain ignored.

## RT1-TIER-QUAL - T2 acquisition hidden prerequisite; `operatorQualifiedTiers` has no writer

**Severity:** Medium
**Status:** Open

**Claim.** `machineTierAllowedFor` admits T2 only when `state.machinery.operatorQualifiedTiers` contains `'T2'` or an employed worker carries `equipment_training`. `operatorQualifiedTiers` is declared in `src/farmbench/engine/state/types.ts:383` and read in `src/farmbench/engine/equipment-acquisition.ts:35`, but has **no writer** in `src/`. The opening state has no labour record, so `buy_machine`/`lease_machine` on the 150-hp tractor return `TIER_NOT_QUALIFIED` with `enablingTool: 'manage_workforce', certification: 'equipment_training'`. That recovery path requires first hiring a worker (`hire_worker`) and then a seeded, paid exam (`attemptCertification` requires `worker.employed`), so a correct agent can arrive but only through an undisclosed multi-step hiring path; the advertised `operatorQualifiedTiers` seam is dead.

**Evidence.** Source-verified: `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor:33-45`; `src/farmbench/engine/workforce.ts#attemptCertification:1032-1043` (rejects non-employed/unknown workers); `src/farmbench/tools/registry/machinery.ts:853-865` and `:1703-1714` (rejection hint); `src/farmbench/engine/scenario.ts#buildStartingState` (no opening labour seam). Historical: reported as F-03 in other entity audits.

**Fix.** Add a live writer for `operatorQualifiedTiers`: either extend `src/farmbench/engine/workforce.ts#attemptCertification` with an owner (`W-owner`) branch that stamps `state.machinery.operatorQualifiedTiers`, or let `machineTierAllowedFor` read an owner certification seam. Update the `TIER_NOT_QUALIFIED` hint in `src/farmbench/tools/registry/machinery.ts:853-865`/`:1703-1714` to name the owner action when no worker is employed.

**Regression scenarios.**
- Positive: a solo owner with no hired worker earns the documented qualification and can then buy/lease the 150-hp tractor without a hidden hiring prerequisite.
- Negative: an unqualified caller is still refused with a specific `TIER_NOT_QUALIFIED` naming a registered enabling tool, and no cash or machine identity is minted on the refusal.

## RT1-AUTO-LAYUP - Night lay-up is unconditional; the explicit tool request branch is dead

**Severity:** Medium
**Status:** Open

**Claim.** `applyMachineLayUp` sets `const automatic = true` unconditionally. Every idle, serviceable, non-laid-up machine in freezing season with a covered shed slot is laid up at Night and charged 8,500¢, whether or not the agent called `lay_up_machine`. The `else if` branch that checks `layUpRequested` and emits `NOT_REQUESTED` is unreachable. The docs describe the public tool as the lay-up path; in current source the tool is redundant for standard runs and the agent cannot keep a machine out of storage to work a winter window without explicitly drawing it back out (`unlay_machine`/`draw_machine_from_layup`, themselves 8,500¢ or free). This is hidden state transition plus an unrequested annual charge.

**Evidence.** Source-verified: `src/farmbench/engine/machinery-system.ts#applyMachineLayUp:2442-2459` (`automatic = true`), Night call at `:676-678`, cost `MACHINE_LAY_UP_COST_CENTS = 8_500` at `:2356`; tool path `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry:1517`. `lat.md/machinery-labor.md#Acquisition and auctions` frames the tool as the trigger.

**Fix.** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp:2442`: gate the automatic pass on a run/option flag (e.g. `automaticLayUpEnabled`) defaulting to the documented explicit-request behavior, or remove the dead `else if` and document that lay-up is automatic. Ensure the once-per-year cost guard still prevents a second 8,500¢ charge after the tool path stamps `layUpYearIndex`.

**Regression scenarios.**
- Positive: an agent that calls `lay_up_machine` sees exactly one 8,500¢ charge and the machine protected; an agent that does not call it keeps the machine in service through a winter work window if a run flag disables auto lay-up.
- Negative: no machine is laid up twice in one year, and a failed/full shed never produces a protective `laidUp` stamp or a charge.

## RT1-SPEED-SCOPE - Catalog 30 kph rating governs switch travel only, not field pace

**Severity:** Low
**Status:** Open

**Claim.** The catalog `working_speed_kph = 30` for `row_crop_tractor_150` is resolved by `travelSpeedKphFor` and used only for attach/header switch travel in `configure_machine`. Field-work duration comes from implement geometry and area rate in `physics.ts#planOperation`; the tractor's own rating never sets field throughput. This is a disclosed scope limit rather than a dead mechanic.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#travelSpeedKphFor:807`, called at `src/farmbench/tools/registry/machinery-configure.ts:360` for `switchKm`; `src/farmbench/engine/physics.ts#planOperation` derives field hours.

**Fix.** `src/farmbench/engine/machinery.ts#travelSpeedKphFor:807` - keep the switch-travel authority but document it explicitly (or add a distinct `field_speed_kph` catalog field if field pace is ever intended to be power-unit-governed). No economic change required.

**Regression scenarios.**
- Positive: a higher catalog speed reaches the field sooner on an attachment switch but does not till/plant faster.
- Negative: two machines with identical implements and different catalog speeds produce identical field-work hours and fuel burn.

## RT1-AUCTION-LOG - `list_machine_auction` description misstates when the 7,500¢ fee posts

**Severity:** Low
**Status:** Open

**Claim.** The tool description says "A reserve above the hammer fails as not_sold and posts the flat 7,500¢ failed-sale fee once" at listing time. In source the fee is posted only at `settle_machine_auction` when the reserve actually fails; `list_machine_auction` posts no cash, and `relist_machine_auction` explicitly charges `relistFeeCents: 0`. Materially misleading about where money moves, harmless to state.

**Evidence.** Source-verified: `src/farmbench/tools/registry/machinery-auction.ts:35-36` (description) versus `:234-266` (fee posted at failed settlement) and `:489-508` (free relist).

**Fix.** `src/farmbench/tools/registry/machinery-auction.ts:35-36` - reword to "the 7,500¢ failed-sale fee is posted once by `settle_machine_auction` when the reserve fails; relisting is free."

**Regression scenarios.**
- Positive: listing a machine posts no ledger entry; a failed reserve posts exactly one 7,500¢ line; a relist posts none.
- Negative: a successful hammer at any reserve never posts the failed-sale fee, and a second settlement of a `not_sold` listing is refused with `NEEDS_RELIST`.

Back to the [pack index](README.md).

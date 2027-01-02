# Findings and fixes

Re-derived on 2026-12-29 from current source for
`prompts/plan-prompt/equipment-25-mechanical-weeder.md`.

Evidence class: `source-verified` only (no runtime probe). The catalog identity,
acquisition, work-order, weather, fuel, wear, repair, lay-up, seedbank/resistance
and resale paths are present and reachable in source; the findings below are the
remaining gaps or drifts.

| Id | Severity | Finding | Exact fix | Positive regression | Negative regression |
|---|---|---|---|---|---|
| F-01 | Medium | Opening field observation hides weed stage/pressure and the next enabling tool. In `src/farmbench/engine/observe-views.ts` the `weedStage`/`weedPressure`/`weedControl` block is gated on `field.weedSeedbank !== undefined` (the unwrapped field is never given a seedbank by `src/farmbench/engine/scenario.ts`), while every settlement and gate defaults to `DEFAULT_WEED_SEEDBANK` (0.15). The opening `buildObservation` therefore publishes `weedRisk` but omits `weedStage`, `weedPressure`, `rowCrop` and `weedControl.nextEnablingTool` on the exact field the agent must decide to weed. | In `src/farmbench/engine/observe-views.ts` (`projectFieldView`), replace the `field.weedSeedbank === undefined ? {} : ...` guard with an unconditional block that reads `const seedbank = field.weedSeedbank ?? DEFAULT_WEED_SEEDBANK` and publishes `weedStage`, bounded `weedPressure`, `rowCrop`, `hoeInjuryRisk` and `weedControl` (omit `weedControl` only when `stage === 'large'`). | `tests/unit/engine/observe.test.ts`-style case: a fresh `createStandardScenario()` field with no persisted `weedSeedbank` returns `weedStage === 'small'`, `weedPressure === 0.25` and `weedControl.nextEnablingTool === 'start_work_order'`. | Negative: a field with a persisted `weedSeedbank = 0.6` returns `weedStage === 'medium'`; a `large` seedbank returns no `weedControl`; a forged caller `weedPressure` argument does not change the observation. |
| F-02 | Medium | The 0.5 h attach switch is not charged when the implement is named through the work-order `tool` argument. `src/farmbench/tools/registry-work-orders.ts#resolveOperationSeams` stores the implement on `order.configuredAttachmentId`; `src/farmbench/tools/registry-work-order-activation.ts#resolveMachineBinding` only derives `attachmentArg` from `input.attachmentId` or the tractor's stamped `attachmentId`, so activating that order with only `machineId`+`operatorId` yields `switchHours = 0` while `src/farmbench/engine/scheduler/machine-capability.ts` still resolves the configured attachment and dispatches the work. | In `resolveMachineBinding`, fall back to `order.configuredAttachmentId`/`order.configuredHeaderId` when the caller passes no `attachmentId`/`headerId`, and compare against the tractor's current `attachmentId` so `attachChanged`/`switchHours` reflect the real field-edge change. | Positive: creating a `weed` order with `tool: 'mechanical_weeder'` and activating with only a 75 hp tractor + operator records `switchHoursPending = 0.5` and charges the switch time before field hours. | Negative: re-activating an order whose tractor already carries that implement charges 0 switch hours; an `implementId` that is not owned is refused `VALIDATION_ERROR` and no switch hours are written. |
| F-03 | Low | Auction age constants are dead drift. `src/farmbench/engine/machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR` (0.04) and `#AUCTION_MIN_AGE_FACTOR` (0.4) are exported but have no consumer. `auctionRealisedGrossCents` prices through the shared `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` (hours wear up to 0.6, age 5%/yr capped 0.4, 25% used-sale haircut), so the documented "4%/year with a 0.4 floor" does not describe live valuation. | Remove the two unused constants from the exported surface, or mark them in code as legacy and update the published docs (`lat.md/machinery-labor.md`, tool description) to state the single `appraisalResaleCents` basis (5%/yr, 0.4 age floor, 0.6 hours floor, 25% haircut). | Positive: an auction quote test asserts `grossCents` equals the seeded noise band around `appraisalResaleCents` of the persisted mark; no second age curve is used. | Negative: a test asserts the exported constant is absent from the public surface (or has no consumers), preventing a second valuation path from reappearing. |
| F-04 | Low | `lat.md` / prompt arithmetic drift on the auction basis: `resaleValueAtCondition` (machinery.ts) prices condition only (no hours), and hours/age/haircut are applied separately by `realisticResaleValueCents`, while the prompt describes `resaleValueAtCondition` as pricing condition and hours. Also `weatherWearMultiplier` checks mud before frozen, so a field that is simultaneously saturated and frozen returns ×2.5, not ×1.6. | Document precedence in `weatherWearMultiplier` (mud ×2.5 supersedes frozen ×1.6; forced ×1.5 stacks on either) and document that the resale quote = condition (`resaleValueAtCondition`) × `appraisalResaleCents` (hours/age/haircut) so readers do not read hours into `resaleValueAtCondition`. | Positive: unit test asserts `resaleValueAtCondition` = round(basis × condition/100); a second test asserts mud+frozen+override = 3.75. | Negative: a dry frozen field returns 1.6 (not 2.5), and a warm muddy field returns 2.5. |

## Notes

- The prior report's five "symbol not exported" findings (F-01..F-05 there) were
  stale: `applyMachineLayUp`, `runScheduledMaintenance`,
  `applyCalibrationConsequences`, `lay_up_machine` and `applyMachineOdometer`
  are present and reachable through their callers (the Night pass,
  `machineryToolEntries`, and `createMachinerySystem`); whether they are
  re-exported is cosmetic for a provider tool and is not a defect.
- The prompt's caveats WEED-01 and HOE-01 were checked in current source:
  a persisted `field.weedResistance` stamp exists (written on completion and
  guarded in `assertStateInvariants`), and `fieldMoaResistance` relieves
  per-mode spray resistance by 0.1 per completed mechanical weed pass; the lane
  gates `HOE_NON_ROW_CROP`, `ROW_SPACING_MISMATCH` and `CANOPY_CLOSED` exist.
- `COMMON-06`, `COMMON-08`, `F-EQ-02`, and the weed-activation gates noted in
  the prompt are confirmed present in current source and are not re-reported.
- No source, test, catalog, config or `lat.md/` file was modified.

## Implementation status

Implemented on 2027-01-02 against the current (shared, parallel-worker-dirty)
tree. Verification commands and results are recorded in
[verification.md](verification.md).

| Id | Severity | Status | Files / symbols changed | Evidence | Behavior change |
|---|---|---|---|---|---|
| F-01 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts` (`projectFieldView` weed block made unconditional, reads `field.weedSeedbank ?? DEFAULT_WEED_SEEDBANK`) | `tests/unit/entity-readiness/equipment-mechanical-weeder-readiness.test.ts` F-01 (4 tests: fresh small/0.25/weedControl, persisted medium, large hides weedControl, raw seedbank never published) | A field with no persisted seedbank now publishes `weedStage`/`weedPressure`/`hoeInjuryRisk`/`weedControl` from the same `DEFAULT_WEED_SEEDBANK = 0.15` that settlement and gates already assume. |
| F-02 | Medium | Implemented and verified | `src/farmbench/tools/registry-work-order-activation.ts` (`resolveMachineBinding`: `attachmentArg` falls back to `order.configuredAttachmentId` (excluding the `hand` labour mode), `headerArg` falls back to `order.configuredHeaderId`) | Same test file F-02 (3 tests: tool-created order charges `switchHoursPending = 0.5` with only machine+operator; a tractor already stamped with the implement charges 0; unowned implement refused `VALIDATION_ERROR` with no state write) | Activating an order created with `tool: mechanical_weeder` now charges the 0.5 h field-edge attach switch instead of silently running at 0 switch hours. |
| F-03 | Low | Implemented and verified | No code change needed: `AUCTION_AGE_DEPRECIATION_PER_YEAR` / `AUCTION_MIN_AGE_FACTOR` are already absent from `src/farmbench/engine/machinery.ts`; single valuation authority is `appraisalResaleCents` (5%/yr, 0.4 age floor, 0.6 hours floor, 25% haircut) | Same test file F-03 asserts neither constant exists in the machinery source; in-repo peers `equipment-baler-hay-equipment.test.ts` / `equipment-field-cultivator-15ft.test.ts` assert the same | None (dead surface was removed before this pass). |
| F-04 | Low | Implemented and verified | `src/farmbench/engine/machinery.ts` doc comments on `weatherWearMultiplier` (mud ×2.5 supersedes frozen ×1.6, forced ×1.5 stacks → 3.75) and `resaleValueAtCondition` (condition-only; hours/age/haircut live in `realisticResaleValueCents`/`appraisalResaleCents`) | Same test file F-04 (mud+frozen=2.5, mud+frozen+override=3.75, frozen=1.6, dry not frozen=1; doc comments present) | None (documentation only). |

Notes on the shared tree: several unrelated tests (row-hoe observation, scheduler
gate, mechanical-weeder MW-25-05/07/15) were failing at the time of this pass due
to other parallel worker edits in `observe-views.ts`, `observe-alerts.ts`,
`machinery.ts` and the auction registry; none of those failures are in the code
paths changed here.

# Invariants

One hub defines what a valid farm is, delegating per-domain checks so failures attribute to one subsystem.

Invariants run on every validated tick and on every persisted read, making corruption fail fast. See [[state-model#Core and extensions]] for the shapes being guarded.

## Invariant hub

The hub composes every domain assertion and is the only entry point callers use.

[[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] runs clock, ledger, scheduler, soil, and per-domain checks in a fixed order. [[src/farmbench/engine/state/invariants.ts#assertFieldChemicalState]] bounds field `weedSeedbank`, `herbicideCarryover` and the work-order-derived same-mode `sprayResistance` to non-negative finite 0..1 values, so a corrupt pressure cannot silently disable a spray gate. Keeping one entry point prevents a caller from checking only part of state. The hub itself enforces cross-cutting rules before delegating: `schemaVersion === 1`, uniqueness across the twelve id collections plus bound machine and operator, non-negative safe-integer sweeps, ledger cash equal to `finance.cashCents` and term loans to `termLoans`, operation/`effectData.kind` coupling with fertilizer reservation bounded by inventory, crop-stand quality-ledger and sensitivities-sum-to-one checks, and forward/deferred contract status rules.

[[src/farmbench/engine/state/invariants-insurance.ts#assertInsuranceState]] is the insurance-aware gate called by [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] in the hub, so a corrupt claim year, negative money or a paid claim without a covered notice fails at the phase boundary instead of after settlement. It walks every policy on the optional `state.insurance.policies` seam: policy ids must be unique non-empty strings, `premiumCents` and any `settledCents` must be non-negative safe integers, and `claimYearIndex` may not be in the future. `claimLossDay` and `claimReportedDay` must be both present or both absent, each in `1..365`, with reporting not before loss; any `adjusterHoldUntilDay` is bounded to at least the reported day and at most `372`, and `settledYear` may not be in the future. A positive `settledCents` is legal only when `settledYear` is set, `claimNoticeMet` and `claimDocumentsComplete` are both true, and `claimYearIndex === settledYear`, so a payout cannot be invented without a noticed, documented, covered claim. The module imports only the farm-state type and mirrors the optional claim fields on the insurance policy, so adding a claim field requires a matching rule here and a backlink from the hub.

## Foundation and extra

Foundation seams and miscellaneous record rules cover versioned bounds and scheduled items.

[[src/farmbench/engine/state/invariants-foundation.ts]] validates foundation seam enums and bounds. [[src/farmbench/engine/state/invariants-extra.ts]] validates certifications, conditions, scheduled items, owner injury/exposure seams (`assertOwnerWorkState`), the supervisor hierarchy plus task lifecycle (`assertDelegationState`, including non-negative `wastedHours` and `progressHours` bounded by `requiredHours`), bounded wildlife control and observation records on fields, soil amendments and preventive-health tasks, the operations logbook (`assertOperationsLogState`), incidents (`assertIncidentState`), value-added lines and batches (`assertValueAddedState`) and security controls and alarms (`assertSecurityState`); companion crops, grazing records and species detail are validated in the crop/animal care pass, with farm plans (`assertFarmPlanState`), imagery orders (`assertImageryState`) and land enrollments (`assertLandEnterpriseState`) as their own bounded validators. [[src/farmbench/engine/state/invariants-extra.ts#assertDrainageState]] bounds tile design to the published envelope and trafficability gain to 0..0.25; [[src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots]] bounds rotation history, beneficial-input lots and dated graded-lot stamps, and [[src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState]] caps only active beneficial releases while requiring globally unique release ids. [[src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState]] also bounds energy-site meter readings (`capacityKw`, `performanceRatio`, settled solar/wind/kWh/condition stamps) and digester ids, dates and non-negative capital/revenue, so a corrupt meter cannot inflate energy NAV. The same crop/animal-care pass validates each field's inline perennial block: a published crop id and training system, a day in 1..365, crop load in 0..100, and at most four bounded annual yield observations, so a malformed orchard cannot reach settlement.

## Livestock and community

Animal invariants check herd, care, and apiary state; community invariants check social records.

[[src/farmbench/engine/state/invariants-livestock.ts]] validates herds and apiary contracts. [[src/farmbench/engine/state/invariants-community.ts]] validates care ledgers, community standing, and reputation. [[src/farmbench/engine/state/invariants-community.ts#assertSubscriptions]] bounds retained paid subscriptions to catalog ids, unique records, non-negative cost, a 0..1 noise multiplier and dated expiry/lag reductions, so an unknown or forged subscription cannot change observation fidelity or advice fee waivers.

## Sensing, water, waste, manure

Sensing, marketing, water, waste, and manure each have bounded structural rules.

[[src/farmbench/engine/state/invariants-sensing-marketing-water.ts]] checks sensing, marketing, and water seams. [[src/farmbench/engine/state/invariants-waste.ts]] checks waste state, and [[src/farmbench/engine/state/manure-invariants.ts]] checks manure records and plans.

## Advanced systems

Opt-in advanced enterprises validate their own seams without importing each other.

[[src/farmbench/engine/state/invariants-advanced-systems.ts]] checks climate, competitors, delegation, ecosystem, genetics, negotiation, options, and supply-shock state. Protected-field greenhouse climate is a separate bounded seam validated by [[src/farmbench/engine/state/invariants-extra.ts#assertGreenhouseState]] from the invariant hub, not by the advanced-systems group. Each module stays cross-domain-import free so failures name exactly one subsystem.

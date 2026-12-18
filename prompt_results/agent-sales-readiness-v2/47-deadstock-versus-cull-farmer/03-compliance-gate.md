# Stage 3 — Compliance gate

**Verdict: Works, with duplicate authority.**
`deadStockCompliance` is a pure predicate, but both of its live callers post real state changes:
a late-disposal fine at the care action, and nightly compounding fines + neighbour complaint +
outbreak at the finance Night close. It is not notice-only. The problem is that a *second* Night
authority prices the same spill/dead-stock duties without the once-key discipline, so compliance
can be charged twice.

## What the docs promise

- `lat.md/environmental-systems.md#Waste handling`: waste duties are "scheduled obligations with
  penalties"; a notice-to-comply accrues `noticeFineCents`; the waste inspection samples duties.
- `lat.md/environmental-systems.md#Waste handling#Night-bound inspection and advisory separation`:
  "Waste inspection settles only on the Night tick through one outcome reader and one duty
  charger, with fines accruing once per due day".
- `lat.md/invariants.md#Sensing, water, waste, manure`: spill records must be structurally valid
  and `reportingThresholdStatus` stays `unconfigured`.

## What the code does

`deadStockCompliance(severity, hoursElapsed)` (`src/farmbench/engine/waste-system.ts:392-400`)
has two live callers:

- `disposalClock` (`src/farmbench/engine/livestock-husbandry.ts:1446-1506`), called by
  `husbandry_task task:dispose` (`animal-care.ts:703`). A `DISPOSAL_LATE` result posts
  `LATE_DISPOSAL_FINE_CENTS` (15,000) to `losses` and drops health by 2
  (`animal-care.ts:753-770`).
- `staleDisposalClock` (`livestock-husbandry.ts:1548-1580`), called by
  `advanceDisposalCompounding` (`:1658`), itself called every Night by
  `disposalCompoundingNight` (`src/farmbench/engine/finance/lifecycle-night.ts:42-47`). It posts
  `disposalCompoundCharge` via `payOrAccrue`, records a neighbour complaint and can seed a
  disease.

Separately, two different Night functions inspect waste:

- `advanceWasteNightTick` (`waste-system.ts:487-798`) is called from `covenantsNight`
  (`src/farmbench/engine/finance/lending-night.ts:168`). It charges sampled missed duties
  (`chargeWasteDuty`, once per duty per day), posts per-tick capped spill liability with a
  `wasteLiabilityStamp` once-key (`waste-system.ts:547-617`), and accrues notice-to-comply fines.
- `advanceWasteInspectionNight` (`src/farmbench/engine/automation.ts:452-542`) is called from
  `runNightAutomations` (`:558`), which the scheduler runs every Night
  (`lat.md/scheduler.md#Standing night automations`). It computes the same
  `wasteInspectionOutcome` and posts `outcome.liabilityCents` through `payOrAccrue`
  (`automation.ts:503-520`) with **no once-key and no already-posted counter**.

## What works

- Non-compliance from `deadStockCompliance` is not just logged: it reaches a ledger fine at the
  care action and a nightly compounding charge plus standing/outbreak effects.
- The dead-stock duty charge goes through `chargeWasteDuty` (`waste-system.ts:190-215`), a
  balanced `utilities`/`cash` posting.
- The waste state is structurally validated (`lat.md/invariants.md`; `invariants-waste.ts`).
- Notice-to-comply fines are once per due day (`waste-system.ts:622-677`).

## What is broken or missing for an AI agent

1. **Duplicate Night liability for the same spill.**
   `advanceWasteInspectionNight` posts the full pollution liability every Night an uncontained
   spill exists, while `advanceWasteNightTick` posts the same liability once, capped per tick and
   net of what already posted. For one 1-unit spill the first charges 500 c *every night forever*
   and the second charges 500 c once. Live-caller chains:
   `runNightAutomations` → `advanceWasteInspectionNight` → `payOrAccrue` (no once-key), and
   `covenantsNight` → `advanceWasteNightTick` → `postLedgerEntry` (once-keyed).
2. **The automation path ignores the pollution rider** (`pollutionRiderFor` is used only by the
   waste-system path), so an insured farm is still charged the full penalty there.
3. **Both paths emit `NOTICE-WASTE-INSPECTION-<year>-<day>`**, deduped only by suffixing, so the
   inbox gets two inspection notices for one night.
4. **Standing hits are notice-only.** `wasteInspectionOutcome.standingHit` appears in the notice
   text but no reputation/standing mutation consumes it in either Night path; only the separate
   compounding path calls `recordNeighbourComplaint`.
5. **The dead-stock leg of inspection is dormant unless the agent first creates the waste seam.**
   `advanceWasteNightTick` returns immediately when `extendedSystems.waste` is absent
   (`waste-system.ts:491-492`), and the standard opening has no waste seam
   (`src/farmbench/engine/scenario.ts` opening state; `state/types.ts:214` marks it optional).
   Only an agent call such as `collect_waste` or `record_spill`
   (`src/farmbench/tools/registry/operations.ts`) creates it.
6. **Dead-stock duty severity is hard-coded at the 48 h midpoint** in both inspection paths
   (`waste-system.ts:689`), so the 24–72 h severity scaling never reaches the 22,000 c duty.

## Fixes

- Delete `advanceWasteInspectionNight` from `runNightAutomations` (`automation.ts:558`) or reduce
  it to a pure read: `advanceWasteNightTick` is the documented single outcome reader and duty
  charger. If both are kept, give the automation posting the same `wasteChargeOnceKey` and
  `wasteLiabilityPostedKey` accounting, and pass the rider.
- Pass the real `deadStockConditionSeverity` into the waste inspection and use the shared
  outstanding-carcass helper from stage 2.
- Consume `standingHit` once (e.g. `adjustReputation` on the regulator counterparty) or remove it
  from the outcome/notice so a readout does not imply a consequence that never lands.
- Seed the `waste` seam in the opening state (empty spills + a collection schedule) so the
  dead-stock and collection duties are enforceable from day 1 instead of after an unrelated call.

## Evidence ledger

| Claim | Evidence | Label |
|---|---|---|
| `deadStockCompliance` gates fines/compounding | `animal-care.ts:753-770`; `livestock-husbandry.ts:1658-1772` | source-verified |
| Two Night inspection settlements | `automation.ts:452-542,558`; `lending-night.ts:168`; `waste-system.ts:487-798` | source-verified |
| Uncapped repeat posting | `automation.ts:503-520` (`payOrAccrue`, no once-key) vs `waste-system.ts:547-617` | source-verified |
| Waste inspection needs the seam | `waste-system.ts:491-492`; `scenario.ts` opening has no waste | source-verified |
| Standing hit unconsumed | `waste-system.ts:749` message only | source-verified |

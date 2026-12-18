# Stage 1 — Orientation

Question: does status expose design capacity, freeboard, fill fraction, MMP cadence and turn-due state?

Re-audit after remediation. Static audit only: no test, check chain or 365-day season was run.

## What works

- **source-verified** `manage_manure action:status` (`src/farmbench/tools/registry/manure-storage.ts:210-259`) now publishes, per facility, `capacityKg`, `levelKg`, `fillFraction`, `freeboardKg` and `daysToFull`, plus `dailyGenerationKg` (`calibrated_per_head`) and `nightFillKg` (`herd_pool_delta`) with estimator labels, `mmpCadence`, `turnDue`, `haulsThisYear`/`haulLimitPerYear` and windrow rows.
- **source-verified** the observation's manure block (`src/farmbench/engine/observe.ts:3847-3952`) publishes per-facility `fillPct`, `freeboardKg`, `daysToFull`, `overflowFineCents` and `conditionPct`, windrow `stage` (`turning`/`curing`/`ready`), `ageDays`, `cureTargetDays`, the `massLedger` and recent applications.
- **source-verified** `get_mmp_status` (`src/farmbench/tools/registry/compliance.ts:777-798`) returns `manureManagementStatus`, which carries `annualUpdateCadence` from `mmpCadenceStatus` (`src/farmbench/engine/manure-management.ts:152-180`): P-Index/soil-test due, soil samples required, anniversary-month due and record-retention years.
- **source-verified** MMP penalty state is state-derived: `mmpCadenceView` (`src/farmbench/engine/manure-storage.ts:1290-1360`) distinguishes due, overdue and penalized-but-unpaid years, and the Night `sweepMmpDeadlines` posts the late penalty once per due year (`src/farmbench/engine/compliance.ts:628-694`, wired at `src/farmbench/engine/finance/lending-night.ts:126`).
- **source-verified** the remediation claim "missing status fields" holds: fill fraction, freeboard, days-to-full, turn-due and MMP cadence are all readable without re-deriving engine math.

## Gaps

- **source-verified** alert content is still dropped: `manureAlerts` returns `message`, `severity` and `enablingTool` (`src/farmbench/engine/manure-storage.ts:1169-1269`), but the status handler publishes `alerts: alerts.map((alert) => alert.id)` only (`src/farmbench/tools/registry/manure-storage.ts:257`). This is the prompt's remaining [Medium] caveat and old finding F1.
- **source-verified** the observation carries no manure alerts at all: `buildObservation` never calls `manureAlerts`, and `observe-alerts.ts` only maps the `MANURE_OVERFLOW` notice code to `manage_manure` (`src/farmbench/engine/observe-alerts.ts:4512`). Freeboard, turn-due, cured and MMP-overdue states are reachable only by spending a round on `manage_manure action:status`.
- **source-verified** status omits `massLedger`, `manureOverflowMarks`, active variances and pollution-rider state, all of which the observation or other tools expose.
- **source-verified** `daysToFull` returns `365` both for a real one-year projection and as the "no daily generation" sentinel (`src/farmbench/engine/manure-storage.ts:720`), so the agent cannot tell "full in a year" from "never fills".
- **source-verified** facility `conditionPct` is published but has no repair action in `manage_manure`; it only decays (`src/farmbench/engine/finance/structure-wear-night.ts:33-52`).

## Fix

- `src/farmbench/tools/registry/manure-storage.ts:257`: publish the alert objects (`id`, `message`, `severity`, `enablingTool`) instead of ids, or at minimum join the message text beside each id.
- `src/farmbench/engine/observe.ts`: add the `manureAlerts(state)` rows to the observation alert stream (or to `ManureReadinessObservation.alerts`) so a critical overflow/freeboard state is visible without a tool round.
- `daysToFull`: return `null` (or a labelled `projectionBasis`) when there is no generation, so 365 stays an honest projection.
- Add `massLedger`, `overflowMarks`, `variances` and `pollutionRider` to the status payload, and a `repair` action to `manage_manure`.

## Evidence

**source-verified** = read in this checkout. No runtime probe was run.

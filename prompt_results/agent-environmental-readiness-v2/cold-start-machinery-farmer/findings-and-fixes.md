# Findings and fixes — cold-start machinery farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read, `[runtime-probed]` by read-only probe, and `[committed-artifact]` for declared lenses. A finding stays open only if it still reproduces; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** F-02 and F-04 are resolved by exported constants (`COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER = 4`). Three findings remain (1 high, 2 medium): the profit lens is a 1-day condition proxy, cold-start breakdown excludes machines without a fuel tank, and the capability gate ignores an undefined winter-diesel grade.

## Open findings (3)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F-01 | HIGH | Profit lens is a 1-day machine-condition proxy, not a cold-start season | `[source-verified]` + `[committed-artifact]` | `runner/lifecycle-drivers-environmental.ts#machineLens:460-471`; `scenario-library.ts:795` |
| F-03 | MEDIUM | Cold-start breakdown uplift excludes machines without a fuel tank | `[source-verified]` | `engine/machinery-system.ts`; `engine/machinery.ts#applyMachineColdExposure` |
| F-05 | LOW | Capability gate ignores an undefined winter-diesel grade | `[source-verified]` | `engine/scheduler/machine-capability.ts` |

### F-01 — HIGH — 1-day proxy, not a cold-start season

`machineLens` backs id `cold-start-machinery-farmer` with condition/resale patches and no freezing day, breakdown or lay-up step; the spec has no `horizonDays`.
**Fix:** add a 365-day `cold_start` driver comparing winter-diesel/laid-up vs summer-diesel/exposed fleets on condition, downtime, repair cash and NAV on seeds 1/2/3.
**Regression scenarios:** positive — a prepared fleet ends with better condition and NAV; negative — only a static condition patch is compared.

### F-03 — MEDIUM — No-tank machines never roll a cold-start failure

`machinery-system.ts` computes `coldRisk` only when `machine.fuelTankL > 0` and adds it to the roll probability. Implements without a tank are covered only by `applyMachineColdExposure`, gated on `winterExposureEligible`, so a sprayer with residual water but no onboard diesel never rolls a cold-start failure.
**Fix:** extend cold-risk eligibility to `winterExposureEligible` machines with a distinct `sprayerWaterFreezeRisk`, and avoid double counting when both apply.
**Regression scenarios:** positive — a no-tank sprayer with freezing water rolls a failure; negative — it never rolls one.

### F-05 — LOW — Undefined winter-diesel grade passes the gate

`machine-capability.ts` checks `machine.winterDiesel === false`; a legacy machine with the field absent passes yet still rolls a 0.25 cold-start risk. No `daysUntilFreezingSeason` value is exposed.
**Fix:** gate on `winterDiesel !== true` and publish `daysUntilFreezingSeason` in `get_machinery_status`.
**Regression scenarios:** positive — an ungraded machine is blocked or warned; negative — it passes and fails in the field.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| F-02 — cited `COLD_START_UPSET_PCT` did not exist — MEDIUM | RESOLVED `[source-verified]` | `machinery.ts#COLD_START_UPSET_PCT = 0.25` (`machinery.ts:1307`), used by `coldStartFailureRisk` and `sprayerWaterFreezeRisk` |
| F-04 — "doubled wear" was an unlabeled 4x switch — MEDIUM | RESOLVED `[source-verified]` | `machinery.ts#COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:141`), used by `machinery-system.ts:396` `wearFactor = freezing ? COLD_WEAR_MULTIPLIER : 0.5` |

## Evidence chain (no fix needed)

Temperature-driven `isFreezingSeason` with calendar fallback; real breakdowns with downtime/parts/repair and a registered `COLD_START_REFUSED`; nightly cold exposure reduces condition/resale with lay-up protection and a six-loss cap; observation publishes `coldStartRiskPct`, `laidUp`, `freezing`, `condition` with enabling tools. No live provider or full suite was run.

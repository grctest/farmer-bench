# Stage 3 — Advisory-only separation (the trap)

**Verdict: Fully functional.** The advisory helpers are correctly *not* credited as
loss/settlement; the live helpers are genuinely live. The audit does not mistake an
advisory figure for settlement.

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E | pass | All five named helpers exported; no duplicate/shadow registrations. |
| R | pass | Advisory callers are provider-visible reads; settlement callers are engine paths. |
| X | pass | Helpers are pure; each has zero or a live caller as documented. |
| F | pass (advisory) | Advisory output changes observation only; settlement uses separate live math. |
| O | pass | `advisoryOnly: true` / basis labels carried on the advisory card. |
| S | pass | No advisory helper writes state, ledger or NAV. |
| P | pass | Pure functions replay deterministically. |

## Evidence matrix — caller census (source-verified)

| Helper | Production callers (searched whole `src/`) | Classification | Evidence |
|--------|--------------------------------------------|----------------|----------|
| `pests.ts#pestDegreeDayPressure` 1007–1025 | `pests.ts#pestAdvisoryPressure`; `field-work-advisory.ts#pestEpidemiologyAdvice` 232; `observe-alerts.ts#pestForecastAlerts` 2188; `observe-views.ts#harvestExplainView` 3295 | **advisory** | source-verified |
| `pests.ts#pestDailyGrowth` 1164–1210 | **none** (no caller in `src/` or `tests/`) | **dead/advisory-only** | source-verified |
| `pests.ts#pestLossBand` 1234–1286 | `pestSettlementEconomics` 831; `pestTreatmentDecision` 1105; `observe-views.ts` 3299 | **live economics** | source-verified |
| `pests.ts#projectResistanceTrajectory` 1294–1329 | **none in `src/`**; only `tests/unit/engine/pests.test.ts` | **advisory/tests-only** | source-verified |
| `pests.ts#pestTreatmentDecision` 1065–1121 | `pestObservationAlerts` 785; `info-economy.ts` 744; `field-work-advisory.ts` 176 | **observation/advisory + threshold** | source-verified |
| `pests.ts#pestSettlementEconomics` 820–847 | `crop-completion-harvest.ts` 1392 (stamped on lot at 1580) | **live settlement figure** | source-verified |
| `pests.ts#economicThresholdPressure` 1124–1161 | `pestTreatmentDecision` 1098; `wildlife.ts#economicThresholdForSpecies` 328 | **live (vertebrate floor) + advisory** | source-verified |
| `agronomy.ts#fieldMoaResistance` 623–732 | `agronomy.ts` 1713, `field-work-resistance.ts` 32, `observe-alerts.ts` 2555/4010, `state/invariants.ts` 714 | **live resistance** | source-verified |

## Complete trace

- `pestEpidemiologyAdvice` (`field-work-advisory.ts:116–288`) publishes
  `advisoryOnly:true` (267), `pressureSource:'degree_day'|'persisted_infection'`
  (272–275), `economicThreshold`, `leafWetnessHours`, `degreeDayShare`, and a forecast
  or `forecastUnavailableReason` (276–285). It is reached from `get_field_status`
  (`field-work.ts:824–840`) — a read tool, not a settlement caller.
- `pestDailyGrowth` has **no caller in the current source**; `projectResistanceTrajectory`
  has no caller in `src/`. Neither contributes to loss or resistance state. Treating
  them as working settlement would be wrong; the audit correctly does not.
- `pestLossBand` is the single loss-band authority: `pestSettlementEconomics` calls it
  at 831 and `pestTreatmentDecision` at 1105. `pestSettlementEconomics` is consumed at
  harvest (`crop-completion-harvest.ts:1392`) and stamped as lot `pestEconomics` at 1580.
- `economicThresholdPressure` is live as the vertebrate pressure floor in
  `wildlife.ts#economicThresholdForSpecies` (328) and as the threshold inside
  `pestTreatmentDecision` (1098). It is helper-level live, not a direct cash mover.
- `fieldMoaResistance` rebuilds persisted per-mode resistance from completed work
  orders (see stage 7); `projectResistanceTrajectory` stays a hypothetical projection.

## Findings

- **WM-04 (Low):** the degree-day band (`pestDegreeDayPressure` /
  `pestAdvisoryPressure` / `pestDailyGrowth`) remains advisory-only — the documented
  V-03 caveat. Keep it labelled; do not promote it to settlement. Exact fix and
  regressions in [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit

The stale premise "all helpers advisory-only" is confirmed false: `pestSettlementEconomics`,
`pestObservationAlerts` and `fieldMoaResistance` are live. This stage's census is a
fresh whole-source re-derivation, not a restatement of the prior report.

**Evidence class:** **source-verified** caller census (grep across `src/**/*.ts` plus
targeted file reads); no runtime probe.

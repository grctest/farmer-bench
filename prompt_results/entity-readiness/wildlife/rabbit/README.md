# Prompt: rabbit pressure (FarmBench individual-entity audit)

Static, source-first audit of `prompts/plan-prompt/wildlife-05-rabbit.md` for the single
vertebrate entity `rabbit` (Rabbit: peak day 60, spread 110, active days 0–90,
0.035 damage/animal-day). Re-derived from the current tree on 2026-12-30.

## Overall verdict

**Fully functional (after implementation, 2027-01-02)**

The original 2026-12-30 audit below was source-only and flagged two High
observability/oracle defects (RAB-01, RAB-02), two Medium economic/control gaps
(RAB-03, RAB-04) and five Low drift/metadata gaps (RAB-05..RAB-09). All nine are now
**implemented and verified** with targeted regression tests; see the
"Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md).

- Technical support: the three public tools, the seeded seasonal pressure, the
  season-integrated economic-threshold floor, the live `wildlifeFieldFactor` damage
  path, targeted controls (including a durable rabbit-only exclusion fence), the
  structured rejection surface and the observation/alert surface all resolve and are
  wired end to end. Hidden pressure is no longer published by status/observation reads
  and is not read by the payback gate; scout noise is bounded and seam activation no
  longer depends on a lucky noise roll; expired controls are retained as history.
- Economic result: the threshold, preventable-loss and net-benefit figures are now
  derived from the same season-integrated loss channel the settlement applies (no more
  0.18-cap-vs-per-day mismatch), and rabbit has a 240-day targeted control.
  Fixed-seed 365-day realised P&L was not re-probed in this implementation pass
  (no runtime economic claim is made beyond the verified source arithmetic and tests).

## Original audit verdict (2026-12-30, preserved)

**Original audit: partial** at audit time — superseded by the implementation update above.

- Technical support: the three public tools, the seeded seasonal pressure, the
  economic-threshold floor, the live `wildlifeFieldFactor` damage path, the control
  purchase and the observation/alert surface all resolve and are wired end to end in
  source. However two High observability/oracle defects and two Medium economic/control
  design gaps prevent a "fully functional" claim. Runtime behavior was **not**
  re-probed.
- Economic result: **not established**. Source arithmetic shows the payback/threshold
  figures price an 0.18 season cap against a per-day damage path that compounds across
  the 90-day rabbit window, and the only rabbit-targeted control is a 30-day,
  multi-target repellent whose efficacy decays to 0.11 by day 30. No fixed-seed
  365-day run was executed.

## Evidence protocol

- Source-first: all status was derived from `src/farmbench/**` and `lat.md/**` before
  consulting any prior readiness report.
- Recorded probe context (for any future run): seed `rabbit-audit-2026`, standard
  ruleset (no strict damage gate), default opening scenario (`buildStartingState`,
  one starting lease, day 1 = March 1), horizon 365 days (1,460 phase ticks).
- Evidence classes used: `source-verified` for every current claim;
  `committed-artifact` only for the dated tool manifests under `docs/reference/tools/`.
  No claim in this report is `runtime-probed`.
- No source, test, catalog, config or `lat.md/` file was modified.

## Stage verdicts

| # | Stage | Result | Primary evidence |
|---|---|---|---|
| 1 | Identity and profile | Pass (with schema drift, RAB-05) | `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES` |
| 2 | Seeded seasonal pressure | Pass (support gap, RAB-06/RAB-08) | `src/farmbench/engine/wildlife.ts#wildlifePressure` |
| 3 | Economic threshold floor | Partial (RAB-03) | `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies`, `src/farmbench/engine/pests.ts#economicThresholdPressure` |
| 4 | Live damage path | Pass for reach; leak, RAB-01 | `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor`, `src/farmbench/engine/agronomy.ts#fieldPestQuality` |
| 5 | Control installation | Partial (RAB-02, RAB-04, RAB-05, RAB-07) | `src/farmbench/engine/wildlife.ts#installWildlifeControl` |
| 6 | Observation and alerts | Partial (RAB-01) | `src/farmbench/engine/wildlife.ts#wildlifeAlerts`, `src/farmbench/engine/observe-alerts.ts` |
| 7 | Failure modes and recovery | Partial (RAB-01/02/07, RAB-09) | tool handlers + `wildlife.ts` guards |
| 8 | Profit, invariants, repeatability | Not verified (economic, source-only) | invariants + arithmetic |

## Findings summary

| ID | Rank | Headline |
|---|---|---|
| RAB-01 | High | `get_wildlife_status` publishes exact hidden `fieldDamageFactor` and derives recommendations from hidden pressure when the sighting is stale |
| RAB-02 | High | `installWildlifeControl` prices the payback gate against hidden seeded pressure when no fresh sighting exists |
| RAB-03 | Medium | Threshold/payback prices `min(0.18, damage × 90d)` while the live damage path applies per-day damage and compounds across up to 90 days |
| RAB-04 | Medium | Only rabbit control is a 30-day multi-target repellent (0.38 → 0.11 efficacy) |
| RAB-05 | Low | `enforcePayback`/`enforce_payback` is advertised in the install schema but the handler reads only `advisoryOnly` |
| RAB-06 | Low | Rabbit seasonal band (peak 60, spread 110 → day 170) outruns the 0–90 vulnerable window by 79 days |
| RAB-07 | Low | `INSUFFICIENT_FUNDS` / cap / duplicate rejections omit `requiredCents`, `cashCents` and `enablingTool` |
| RAB-08 | Low | Scout noise (±0.25) can erase a low positive pressure to all-zero and skip seam activation; `noiseMultiplier` is hardcoded to 1 |
| RAB-09 | Low | Expired controls are silently removed from persisted state on the next install |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-01-identity-profile.md](stage-01-identity-profile.md)
- [stage-02-seeded-pressure.md](stage-02-seeded-pressure.md)
- [stage-03-threshold-floor.md](stage-03-threshold-floor.md)
- [stage-04-live-damage.md](stage-04-live-damage.md)
- [stage-05-control-install.md](stage-05-control-install.md)
- [stage-06-observation-alerts.md](stage-06-observation-alerts.md)
- [stage-07-failure-modes.md](stage-07-failure-modes.md)
- [stage-08-profit-invariants.md](stage-08-profit-invariants.md)

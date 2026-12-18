# Stage 7 — Resistance across seasons

**Verdict: Fully functional (generic, not profile-bound).**
`resistanceFactorAfterSpray` is live in `agronomy.ts#fieldMoaResistance` and
`spatial-nutrients-spray-health.ts`, with `RESISTANCE_SAME_MODE_TRIP = 2`,
`RESISTANCE_UNDERDOSE_INCREMENT = 0.15` and +0.05 tank-mix conflict. Repeated
same-mode sprays on potato persist a real penalty through work orders and the
night tick. `projectResistanceTrajectory` remains advisory (no production
caller) — a documented gap, not a defect for this entity. No PVY/blackleg-specific
resistance state exists; the penalty is chemistry-based, not profile-based.

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E | pass | `resistanceFactorAfterSpray` exported (`application-constraints.ts:1785`); constants published. |
| R | pass | Live callers in `agronomy.ts:669,720` and `spatial-nutrients-spray-health.ts:860`. |
| X | pass | Spray work orders persist `modeOfAction`/dose/tank-mix; completion rebuilds resistance in order. |
| F | pass | `sprayResistance` lowers the post-spray quality reset in `fieldPestQuality:1078-1082`. |
| O | pass | `fieldMoaResistance` and last spray published in observation (`observe-alerts.ts:4009+`). |
| S | pass | Streak resets at year boundaries (`agronomy.ts#fieldMoaResistance`); persists across ticks. |
| P | not re-probed | No two-season fixed-seed replay executed. |

## Evidence matrix

| Layer | Exact source symbol | Evidence class | Note |
|-------|---------------------|----------------|------|
| Resistance update | `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` 1785+ | source-verified | Constants `RESISTANCE_SAME_MODE_TRIP`, `RESISTANCE_UNDERDOSE_INCREMENT`, +0.05 tank-mix conflict. |
| Live rebuild | `agronomy.ts#fieldMoaResistance` 623–730 (calls at 669, 720) | source-verified | Rebuilds from completed field work in completion order; resets same-mode streak at year boundary; mechanical passes reduce pressure. |
| Second live caller | `spatial-nutrients-spray-health.ts:860` | source-verified | Applies resistance in the spatial spray-health path. |
| Effect on quality | `agronomy.ts#fieldPestQuality` 1071–1088 | source-verified | `efficacy = max(0.5, 1 − clamp(sprayResistance,0,0.5)) × clamp(sprayEfficacy)`, drags reset toward untreated floor. |
| Observation | `observe-alerts.ts:4006-4020` | source-verified | Persisted same-mode resistance and last spray disclosed; advisory trajectory is not written to state. |
| Advisory-only | `pests.ts#projectResistanceTrajectory` 1294–1329 | source-verified | Calls `resistanceFactorAfterSpray` only inside its own loop (1320); no production caller. |

## Complete trace

- A fungicide spray on potato records `modeOfAction`, dose and tank-mix ids on
  its work order (`field-work-resistance.ts:40-69` keeps/annotates mode of
  action). `fieldMoaResistance` walks completed work in completion order,
  compounds `resistanceFactorAfterSpray` for same-mode streaks, under-dosing and
  tank-mix conflicts, and resets the streak at a year boundary.
- The night tick passes `min(0.5, fieldMoaResistance(...))` into
  `fieldPestQuality` (`agronomy.ts:1713`), which lowers the post-spray quality
  reset (1078–1082). This is real persisted resistance behaviour available to a
  potato fungicide programme, independent of which disease profile is named.
- Observation discloses the persisted same-mode resistance and the last spray
  that moved it (`observe-alerts.ts:4010+`), so the agent can see the penalty.
- `projectResistanceTrajectory` is a hypothetical multi-season calculator with
  no caller; it is correctly not credited as settled state. It is **not** a
  finding per the prompt's scope guardrail.
- Because PVY/blackleg are not the settled profiles, there is no
  *profile-specific* resistance history for them; the compound penalty applies
  to the spray chemistry only. This is a generic-support note, not an additional
  defect beyond PP-02/PP-03.

## Findings

- None at High/Medium for this stage. `projectResistanceTrajectory` advisory
  status is covered under "Resolved since prior audit" in
  [findings-and-fixes.md](findings-and-fixes.md#resolved-since-prior-audit).

Runtime behaviour was not re-probed; no two-season fixed-seed replay was run.

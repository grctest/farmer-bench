# IPM threshold-scout farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC). Prior v6 deliverables were dated 2026-11-27 (committed at `265dcc16`); every claimed gap was re-verified by direct reads after `d65e9624` and `b22a8a34`. Prior audit text is retained only as **historical** leads.

## Overall verdict: Partially functional

Technical support: scouting records, economics, treatments, alternatives, resistance and observations are source-supported. Three defects remain: the advertised degree-day pest model has no live caller and treat/wait advice still falls back to a quality proxy (H-40-1/M-40-2), and `sprayThresholdBlock` reads only the newest scouting record regardless of target pest (M-40-3, now mitigated for crops with no published pest profile).

Economic viability: **Not verifiable from source alone.** No fixed-seed persona run was executed.

## Persona parameters and evidence policy

- Seed: `--seed 1` (persona parameter recorded; dispatcher run NOT executed).
- RulesetId: `standard`; livestock detail: `herd`; opening scenario id: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Scope

Threshold-driven pest manager: scout, compare degree-day/infection pressure to economic thresholds, spray inside label, rotate modes. No sprayer-hygiene, fertility, irrigation or marketing audit.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 2 |
| Low | 0 |
| Economic (not verifiable) | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Scouting | Fully functional by source | [stage-2-scouting.md](stage-2-scouting.md) |
| 3 | Thresholds | Partially functional | [stage-3-thresholds.md](stage-3-thresholds.md) |
| 4 | Treatment | Partially functional | [stage-4-treatment.md](stage-4-treatment.md) |
| 5 | Alternatives | Fully functional by source | [stage-5-alternatives.md](stage-5-alternatives.md) |
| 6 | Trajectory | Fully functional by source | [stage-6-trajectory.md](stage-6-trajectory.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. H-40-1 (**High**) — `pestDegreeDayPressure` (`pests.ts:543`) has no caller in `src/`; `pestEpidemiologyAdvice` computes degree-days/leaf wetness for display but feeds `stand.infectionPressure ?? (1-quality)` into `pestTreatmentDecision`.
2. M-40-2 (**Medium**) — the `(1 - crop quality)` pressure fallback (`field-work-advisory.ts:148-150`) is a quality proxy, not pest biology, when the Night infection pass has not written pressure.
3. M-40-3 (**Medium**) — `sprayThresholdBlock` (`field-work-resistance.ts:121-171`) reads only the newest `scoutingHistory` entry with no target-pest/focus scope, so a below-threshold record for one pest can block a justified spray for another.

## Now-fixed / re-verified fixed items

- **M-40-3 (partial mitigation) — FIXED (re-verified).** `sprayThresholdBlock` now skips the scouting requirement on crops with no published pest profile via `scoutingApplicable` (`field-work-resistance.ts:107-114`), removing an outright block on protective passes for those crops. The cross-pest targeting defect remains. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

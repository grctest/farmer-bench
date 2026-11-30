# IPM threshold-scout farmer — agent readiness v6 (re-run)

**Re-run metadata:** Re-audited 2026-11-29 from direct reads at HEAD `b170effb` (prior snapshot `b22a8a34`). `pests.ts`, `field-work-advisory.ts`, `field-work-resistance.ts`, `agronomy.ts` and `registry-work-order-activation.ts` were re-opened in current owners. Prior text is **historical** only.

## Overall verdict: Partially functional

Technical support (**source-verified**): scouting, spray work-order booking/activation, label checks, coverage efficacy, resistance persistence, beneficials and weed alternatives are wired through the public surface. Three findings persist: advertised degree-day pressure has no caller (`pestDegreeDayPressure`, H-40-1) so insect advice uses persisted infection pressure or a `(1-quality)` proxy (M-40-2); and `sprayThresholdBlock` ignores target pest/focus/zone, so a below-threshold scout for one pest can block a justified spray for another (M-40-3).

Economic viability: **Not verifiable from source alone**; no fixed-seed persona run (no probe authorization).

## Persona parameters and evidence policy
- Seed `--seed 1` recorded, **not executed**; ruleset `standard`; default opening; 365-day horizon (1,460 ticks).
- Evidence: **source-verified**, **committed-artifact**, **historical**; **no runtime-probed** claim.

## Scope
Threshold-driven pest manager: scout first, treat only at economic thresholds, rotate modes. Sprayer hygiene, fertility, irrigation and marketing out of scope except where a pest decision changes them.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 (H-40-1) |
| Medium | 2 (M-40-2, M-40-3) |
| Low | 0 |
| Economic (not verifiable) | 1 (E-40-1) |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Scouting | Fully functional by source | [stage-2-scouting.md](stage-2-scouting.md) |
| 3 | Thresholds | Partially functional | [stage-3-thresholds.md](stage-3-thresholds.md) |
| 4 | Treatment | Partially functional | [stage-4-treatment.md](stage-4-treatment.md) |
| 5 | Alternatives | Fully functional by source | [stage-5-alternatives.md](stage-5-alternatives.md) |
| 6 | Trajectory | Partially functional | [stage-6-trajectory.md](stage-6-trajectory.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues
1. **H-40-1 (High)** — `pestDegreeDayPressure` (`pests.ts:543`) has zero callers; degree-days/leaf-wetness are display-only at `field-work-advisory.ts:137-175`.
2. **M-40-2 (Medium)** — pressure falls back to `Math.max(0,1-quality)` (`field-work-advisory.ts:157`).
3. **M-40-3 (Medium)** — `sprayThresholdBlock` (`field-work-resistance.ts:102-176`) selects the first non-future scout record with no target-pest/focus/zone scope.

## Now-fixed / resolved item
- **M-40-3 no-profile mitigation — FIXED.** `scoutingApplicable` (`field-work-resistance.ts:113-118`) skips the scout requirement on crops with no published pest profile. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** High 1, Medium 1 open finding(s). Resolved: M-40-3 — no-profile-crop mitigation. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.

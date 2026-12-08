# Ration-and-FCR farmer - agentic readiness audit

Persona: a feed-efficiency nutritionist whose edge is the ration - phased mixes scored against
needs, heat-adjusted intake, bunk-space discipline, and managed transition penalties - played for a
full 365-day season through the public tool surface.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially
functional - unchanged; the enhancement pass confirmed both Medium defects, corrected one Low
finding and added two Medium findings.)

- **Technical result:** the ration tech tree is exposed and executes. `mix_tmr` builds a persisted
  `tmr-ration` lot; `manage_livestock action=feed` debits integer shares from real lots and credits
  reserves; Night `herdDiscipline` consumes `evaluateRation`, `rationSwitchPenalty`,
  `assessBunkSpace`, `sizeWater` and `heatIntakeFactor`; the sale gate applies withdrawal and
  quarantine blocks. Two defects keep it from fully functional: the advertised seven-day transition
  is only a boolean threshold, and a TMR feed that also declares `components` can double-debit or
  falsely reject.
- **Economic result:** **not verifiable** from source. Feed value, weight and mortality are real,
  but a profitable feed-conversion season was not probed (no dispatcher probe authorized).

## Fixed evidence setup

- Seed: 42 (not re-probed)
- Ruleset: current ruleset in the workspace
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (source-only; no `bun test`, check chain, provider, or dispatcher).

## Stage documents

| # | Stage | Document | Result |
|---|-------|----------|--------|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 | Mix design | [stage-2-mix-design.md](stage-2-mix-design.md) | Partially functional |
| 3 | Weather adjustment | [stage-3-weather-adjustment.md](stage-3-weather-adjustment.md) | Functional |
| 4 | Delivery discipline | [stage-4-delivery-discipline.md](stage-4-delivery-discipline.md) | Partially functional |
| 5 | Growth | [stage-5-growth.md](stage-5-growth.md) | Functional |
| 6 | Hazards | [stage-6-hazards.md](stage-6-hazards.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable (source) |

## Findings summary

Ranked detail in [findings-and-fixes.md](findings-and-fixes.md).

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Medium | 4 (2 original + 2 enhancement pass) |
| Low | 3 |

## Enhancement pass

Re-verified against current source (no runtime probe). Counts: **4 confirmed, 1 corrected,
0 invalidated, 2 new** (both Medium). The original verdict is unchanged. See
[findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

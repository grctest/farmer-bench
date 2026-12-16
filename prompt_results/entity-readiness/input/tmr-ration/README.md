# tmr-ration - FarmBench individual-entity readiness audit

Input: `tmr-ration` purchased feed. Prompt:
`prompts/plan-prompt/input-10-tmr-ration.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: `tmr-ration` is a catalog feed row; `evaluateRation` reads the
  persisted wagon-mix list and `TMR_COMPONENTS`/`SPECIES_RATIONS`, completeness
  scales gain/milk, feed lots are uniquely identified and consumed at most once.
  A caller `transitionDays` can evade the switch penalty and a component-fed TMR
  still scores as a 0.75 substitute.
- Economic viability: **not established**.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Catalog identity | fully functional |
| 2 | Purchase and lot | fully functional |
| 3 | Component gate | fully functional |
| 4 | Growth or milk reach | partially functional |
| 5 | Switch discipline | partially functional |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/products/feed.json#tmr-ration`.
- `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS`, `#TMR_COMPONENTS`,
  `#evaluateRation`, `#rationSwitchPenalty`.

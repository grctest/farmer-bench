# peach orchard block - FarmBench individual-entity readiness audit

Entity: `peach` perennial block. Prompt: `prompts/plan-prompt/perennial-03-peach-orchard.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: establishment, training/load, once-yearly prune/thin windows,
  a three-year bearing gate, biennial factor (0.12), grade-based harvest and
  lien-guarded sale exist. No peach sale is possible inside one 365-day run, and
  the NAV basis differs from the removal resale basis.
- Economic viability: **not established**.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity, catalog exclusion, discovery | fully functional |
| 2 | Establishment and block creation | fully functional |
| 3 | Training system and crop load | fully functional |
| 4 | Dormant pruning and annual work | fully functional |
| 5 | Multi-year maturation and bearing gate | partially functional (horizon) |
| 6 | Yield factor mechanics | fully functional |
| 7 | Harvest and grade | not reachable in 365 days |
| 8 | Sale and outlet gates | not reachable in 365 days |
| 9 | NAV, value and removal | partially functional |
| 10 | Alerts and observation | fully functional |
| 11 | Failure modes and recovery | fully functional |
| 12 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES.peach`: 800 chill
  hours, 3-year bearing, 1,500,000c/ac, 15,000 lb/ac, biennial 0.12, target load 60,
  prune 22,000c/ac, thin 30,000c/ac, dormancy 350-60, thinning 90-150.
- `#harvestBlock` returns `NOT_BEARING` while age < 3.

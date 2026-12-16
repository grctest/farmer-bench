# cherry orchard block - FarmBench individual-entity readiness audit

Entity: `cherry` perennial block. Prompt: `prompts/plan-prompt/perennial-04-cherry-orchard.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: establishment, training/load, dormant prune, a strict
  five-year bearing gate, biennial factor (0.1), grade harvest and lien-guarded sale
  are implemented. The longest bearing horizon means a single 365-day run can never
  monetise the block, and the NAV/resale basis split persists.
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

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES.cherry`: 1,000 chill
  hours, 5-year bearing, 2,000,000c/ac, 10,000 lb/ac, biennial 0.1, target load 68,
  prune 26,000c/ac, thin 28,000c/ac, dormancy 355-65, thinning 105-165.
- `#harvestBlock` returns `NOT_BEARING` while age < 5.

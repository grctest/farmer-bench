# apple orchard block - FarmBench individual-entity readiness audit

Entity: `apple` perennial block. Prompt: `prompts/plan-prompt/perennial-01-apple-orchard.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: the block is a priced, NAV-bearing structure with training
  systems, windowed once-per-year prune/thin, a four-year bearing gate, a bounded
  yield factor and an alerting readout. The block cannot sell fruit inside one
  365-day run, and the NAV basis differs from the removal resale basis.
- Economic viability: **not established**; a four-year bearing horizon means the
  run is a capital/NAV play, not an apple enterprise.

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

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES.apple`: 900 chill
  hours, 4-year bearing, 1,800,000c/ac establishment, 20,000 lb/ac, biennial
  strength 0.18, target load 65, prune 24,000c/ac, thin 32,000c/ac.
- `src/farmbench/engine/perennial-blocks.ts#harvestBlock` returns `NOT_BEARING`
  while age < bearing age.
- `src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents` values the
  structure; `#removeBlock` credits salvage.

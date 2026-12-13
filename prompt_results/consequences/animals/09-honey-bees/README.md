# Consequence audit — honey bees

Scope: the catalog `bees` entity (housing `apiary`, feed `sugar-syrup`, products
`honey_extracted` and `pollination`, cap 30 colonies), persisted colony ids `B-<n>`, honey
lots, pollination contracts, apiary siting, hive value and the sell/dispose exits, plus
strictly coupled crops, spray work orders, buyers and neighbours.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeat seeds `2`, `3`) |
| Ruleset | `standard` (`realism_v1` only where bloom/weather seams matter) |
| Opening scenario | standard diversified farm opening |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days (`730` for winter survival / carry-over) |
| Runtime | **not re-probed** (source-only audit; no dispatcher probe authorized) |

## Evidence classes

source-verified · committed-artifact (`lat.md/`) · runtime-probed (none) · historical
(prior run in this folder, re-checked).

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** Colony physics (`updateColony`), the mite
  damage threshold, winter/storage settlement, honey grading, buyer standing/channel
  gates, pollination factor, split gate, id high-water, hive sale and dead-colony disposal
  are implemented with real callers. Defects: hive resale ignores grade/taint/residue/
  queen/standing/withdrawal; two divergent drift-exposure authorities; queenless colonies
  still count as effective pollination hives; siting never refuses; the starvation debit
  stops at grace; and there is no apiary fire/spill or colony-to-colony mite spread.
- **Economic result: functional.** Honey grade multipliers, oversupply discount and
  carry-over storage cost, pollination fee share and hive book value all reach cash/NAV.
  Support cost (feed, treatment, water, moves) is real and separate from revenue; the hive
  resale seam is the one place value is not grade-scaled.

## Files

`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats

- Not every `manage_bees` branch was exhaustively enumerated; the traced paths are
  establish, split, harvest, contracts, upkeep, sell-hive and dispose-colony.
- Mite spread between neighbouring colonies was not found in source (recorded as a gap).
- No probe: winter-loss fractions and parity outcomes are source-derived.
- Prompt-named `lat.md/agent-readiness.md`, `remediation-state.md`,
  `code-quality-improvements.md` and `navigation.md` do not exist; the map files read were
  `livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `tool-catalog.md`,
  `tool-plumbing.md`, `tools.md` and `glossary.md`.

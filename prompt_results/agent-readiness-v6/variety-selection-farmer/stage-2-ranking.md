# Stage 2 -- Ranking

`get_variety_ranking` ranking of registered and catalog varieties by maturity and frost risk.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `observe.ts:1587` single entry; schema admits aliases |
| Reachable | pass | `phase: '*'`, observe domain |
| Executed | pass | `rankVarietiesCanonical` (`varieties.ts:279`) |
| Effective | partial | ranking is advisory only; no decision is persisted |
| Observable/recoverable | pass | assumptions + `UNKNOWN_CROP` |
| Settled/durable | fail | nothing durable records the chosen variety |
| Repeatable/economical | n/a | read-only |

## Trace

- Tool/action: `get_variety_ranking`.
- Handler: `observe.ts:1593`.
- Engine: `rankVarieties` (`src/farmbench/engine/varieties.ts:198`) for engine maturities and
  `rankCatalogVarieties` (`src/farmbench/catalog/varieties.ts:230`) for catalog SKUs, merged by
  `rankVarietiesCanonical` (`varieties.ts:279`).
- Soil interaction: `soilClassYieldMultiplier(field?.soilClass)` post-multiplies the ranked
  factor (`observe.ts:1645`).
- Persisted state: none -- a pure function of day, seed, optional field soil class.
- Observation: `assumptions` readout (`observe.ts:1665`).
- Source symbol: `src/farmbench/engine/varieties.ts#rankVarieties`, `#rankVarietiesCanonical`.
- Evidence class: **source-verified**.

## Findings at this stage

- VS-01 (Medium): no persisted ranking decision. The ranker returns an ordered list but no
  field/season record of the selected variety is written, so later reads cannot reconstruct
  why a variety was planted. `rankVarieties` also takes no field or market-destination
  parameter; `get_variety_ranking` only post-scales by soil class. See findings-and-fixes.md.

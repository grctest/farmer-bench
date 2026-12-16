# realism_v1 deep-detail farmer - testing-readiness record

Prompt: `prompts/testing_prompts/06-realism-v1-deep-detail-farmer.md` (file 6 of 15).

## Scenario

- Fixed seed: `1`; one full season under the only ruleset, `realism_v1`.
- Defaults: `SPATIAL_DEFAULTS = { cellM: 1, zonesEnabled: true, gridEnabled: true }` (`src/farmbench/engine/run-config.ts:82-86`), livestock detail `individual` (`resolveLivestockDetail`, run-config.ts:128-140).
- Focus: zoned fields, individual-detail herd, zone coverage, grid snapshots.
- Evidence labels: **source-verified** (read this session), **committed-artifact** (checked-in JSON), **historical** (`CHANGELOG.md`). No **runtime probe**: FarmBench needs Bun; this environment has only Node.

## Documents

| Document | Covers |
|---|---|
| [config-and-systems.md](config-and-systems.md) | single ruleset, spatial/livestock config, canonical system set, divergence guard |
| [zones-grid-and-commits.md](zones-grid-and-commits.md) | zones, grid tick, coverage masks, zone commit proportionality |
| [livestock-detail-and-persistence.md](livestock-detail-and-persistence.md) | individual caps, SEIR/EPD, grid snapshots, observation paging |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact fixes |

## Headline

The realism path is fully wired for the default layers (soil N/P/K, moisture, compaction, zone strips, quality close), correctly gated, and hash-stable when seams are absent. Several deeper kernels are deliberately opt-in and not exercised by default (reserved raster kernels, polygon coverage, LOD resample helper, sharded parity helper), and the live 1 m Night tick is documented as far above its nominal performance budget. Those are reachability/performance findings, not correctness breaks.

# realism_v1 deep-detail farmer - testing-readiness record

Prompt: `prompts/testing_prompts/06-realism-v1-deep-detail-farmer.md` (file 6 of 15).

## Scenario

- Fixed seed `1`; re-run against the current refactored tree.
- Single ruleset `realism_v1`; defaults `SPATIAL_DEFAULTS = { cellM: 1, zonesEnabled: true, gridEnabled: true }` and livestock detail `individual`.
- Focus: sub-field zones, 1 m grid truth, zone commits, coverage masks, individual livestock detail, grid snapshots, comparability.
- Evidence labels this run: `runtime-probed`, `source-verified (file:line)`, `documented` (for the performance figure).

## Documents

| Document | Covers |
|---|---|
| [config-and-systems.md](config-and-systems.md) | single ruleset, spatial/livestock config, canonical system order, divergence guard, determinism |
| [zones-grid-and-commits.md](zones-grid-and-commits.md) | zones, grid truth, observability tools, coverage encoding, zone commits |
| [livestock-detail-and-persistence.md](livestock-detail-and-persistence.md) | individual caps, SEIR/EPD, herd detail tick, grid snapshots, observation paging |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact fixes |
| [verification.md](verification.md) | probes executed and not executed |

## Overall verdict

**Technically: the core realism path is wired and guarded, but the zone observability surface is not trustworthy.** `realism_v1` is forced, invalid cell sizes/detail levels are rejected, the canonical system set fails closed on divergence, same-seed runs hash identically, `zoneFactor` composes exactly to the legacy whole-field factor, the 1 m grid advances per tick with zone strips and rollup caching, and individual-detail tables are capped. Two real defects sit in `get_zone_detail`: it labels *every cell of the whole field* with the requested zone id (so a Z-01 query returns Z-02 cells too), and it silently resolves a zone id that exists on several fields to the first field when `fieldId` is omitted.

**Economically:** not a production strategy; the question is whether sustained realism use is reachable. It is, for the default layers. Several deeper kernels (reserved raster layers, polygon coverage masking) have no live caller, and the live 1 m Night tick is documented far above its nominal budget - reachability/performance caveats rather than correctness breaks.

# Verification

## Method

- Source-only audit of the named `lat.md` docs (`spatial-internals`, `weather`, `scheduler`, `simulation`, `tool-catalog`, `tool-domains`, `engine-support`, `architecture`, `design-decisions`) and named source files.
- Caller tracing by workspace grep over `src/`, `scripts/`, `tests/` (`*.ts`).
- No dispatcher probe, `bun` run, app start, full test suite or live model provider, per `_rerun/RULES.md`. Runtime behavior is **not re-probed**.
- No source, test, catalog, config or `lat.md` file was modified; writes are confined to this target folder.

## Verified in source

- `applyFertilizerToZones`, `applySprayToZones`, `applyManureToZones`, `applyLimeToZones` have live callers in the scheduler's zone-commit path.
- Untargeted zones are returned unchanged by the zone appliers.
- `spreadPestZoneToZone` is called by `applySpilloverProducer`.
- `bufferMaskBlocked` has no live caller.
- `coverageCappedRate` is applied to fertilizer, spray and manure but not lime.

## Not verified (needs runtime)

- A `--seed 1` half-field doubled-rate probe comparing worked and unworked zone quality/NAV.
- Setback breach behavior at booking versus at commit.
- Drift-shifted deposit on a windy day.

All are marked **not re-probed** in the documents.

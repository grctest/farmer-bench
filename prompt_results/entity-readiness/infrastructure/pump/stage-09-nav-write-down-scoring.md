# Stage 9 — NAV, write-down and scoring

**Stage verdict:** Functional + asymmetry
**Findings:** F-06, F-07
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| NAV aggregator | `scoring.ts#collectRawSums 555-565` | source-verified |
| Asset value helper | `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` | source-verified |
| Divergent helper uncalled | `infrastructure-service.ts#infrastructureAssetNavCents 306-311` | source-verified |

## Complete trace

- **Exposed:** detailed NAV reports `infrastructureAssetNavCents`
- **Reachable:** asset value follows condition/failed from state
- **Executed:** single aggregator writes down asset once
- **Effective:** failed pump reduces NAV; repair restores it
- **Observable:** detailed NAV exposes the bucket
- **Settled:** cash and NAV post once; no double count
- **Repeatable:** duplicate registration rejected

## Fix / next step

Delete or align the uncalled helper; fix opening condition so basis and cash agree.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructureAssetNavCents -> scoring-nav-helpers.ts#infrastructureAssetNavValueCents`, `computeNav`. No dispatcher probe, live provider, `bun test` or full suite was run.

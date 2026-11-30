# Findings and fixes — Neighbour creek (Cedar Creek) (renewed analysis, 2026-11-30 current-source trace)

Scope: only Neighbour creek (Cedar Creek). Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 3 prior finding(s) resolved since the prior audit; 1 finding(s) remain open.

## Open findings

### NB-03 — Low — Low — (Low) — NAV prices neighbour standing but donated points undisclosed

`engine/scoring.ts:399-422` prices neighbour standing via `STANDING_CENTS_PER_POINT` (`:259`) net of `foodBank.donationStandingPoints`; `get_community` (`tools/registry/community.ts:362`) reports standing without the split and says relationships do not affect NAV.

- **Fix:** publish `pricedStanding`/`donatedPoints` per neighbour in `src/farmbench/engine/community.ts#communityReport` and `buildObservation`; correct NAV description.
- **Positive regression:** a neighbour raised by two sales shows higher priced standing and NAV line.
- **Negative regression:** a donation-only gain shows the same band but flat NAV standing line with donated points disclosed.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| NB-01 | generic trade accepts non-commercial neighbour kinds | `TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']` (`community.ts:93-96`) enforced at `tools/registry/community.ts:803-810`, returning `INVALID_COUNTERPARTY` with `validKinds` | source-verified |
| CR-01 | no live setback tool resolved `neighbour-creek` by id | `waterSetbackGate` (`community.ts:628-659`) keyed by `WATER_SETBACK_NEIGHBOUR_ID = neighbour-creek` (`:625`) with `WATER_SETBACK_MIN_DISTANCE_M` (`:626`); live caller at `tools/registry/community.ts:1775`; geometry from `fieldSetbackDistancesFromFeatures` (`water-rights.ts`) | source-verified |
| NB-02 | water-body drift exposure was unconditional | drift exposure is now kind/bounded by `neighbourWithinDriftDistance` and `DRIFT_KIND_MAX_DISTANCE_KM` (`community.ts:576-611`), with `driftExposureForPlacement` (`apiary-quality.ts:740`) and `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` (`certifications.ts:303`) | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| NB-03 | Low | OPEN — Low — (Low) — NAV prices neighbour standing but donated points undisclosed |
| NB-01 | — | RESOLVED in current source (see above) |
| CR-01 | — | RESOLVED in current source (see above) |
| NB-02 | — | RESOLVED in current source (see above) |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.


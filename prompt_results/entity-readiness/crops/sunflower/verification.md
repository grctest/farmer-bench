# Verification - sunflower

## Method

Source-only audit of the current `/workspace/farmer-bench` tree, run under the overnight re-run rules: workspace `/workspace/farmer-bench` only, no permission requests, no full test suite or check chain, no app/dispatcher probes, no live model provider, no source/test/catalog/config/lat.md edits. Every finding was re-derived from current source with grep/read; prior reports were not used to establish status.

## Recorded context for any future evidence run

| Input | Value |
|---|---|
| Seed | `farmbench` (fixed) |
| Ruleset | `realism_v1` (the sole ruleset; no switch exists) |
| Opening scenario | canonical opening via `buildStartingState` (40-acre starting lease, zones and 1 m grid enabled) |
| Horizon | 365 days / 1,460 ticks |
| Detail | individual livestock, spatial zones enabled |
| Driver | scripted or AI, as authorized by the operator |

None of these were executed. The values are recorded so a later probe is reproducible.

## Evidence classes

- **source-verified** - read directly from the current source (function, constant, call site).
- **committed-artifact** - a checked-in artifact (e.g. `docs/reference/scripted-year-baseline.json`).
- **runtime-probed** - executed evidence. **None in this audit.**
- **historical** - a prior report or note, used only as a lead, never as current status.

## What was checked

- Catalog identity and flags (`sunflower.json`, `CROP_IDS`, seed population, variety rows, grain-handling profile, specialty programme, market channels).
- Every prompt-named symbol was located and its callers inspected: catalog, phenology, timing curves, yield, nutrients, harvest, moisture, drying, storage, sale paths, registry, observation, tick, ledger, scoring, invariants.
- Whole-field and zoned harvest settlement were compared branch by branch.
- Unit chain: lb stand -> lb lot -> c/lb quote -> lb<->bu conversions only where genuinely required.
- Prior-run claims were discarded and re-tested: the old zoned-harvest Critical and the zone lot-id collision no longer reproduce in current source, while the final-stand and replant-trigger gaps still do.

## What was not verified

- No runtime behavior was probed: reachability of every tool path under a real dispatcher session, the actual fixed-seed economics, and the interaction of Night passes are **not re-probed**.
- The exact numeric effect of a full sunflower year (profit, NAV) is not claimed.
- Weather-realized maturity for a Jun 15 planting is a source-arithmetic feasibility argument only.
- Queue/capacity blocking of the pound-as-bushel haul path is argued from constants and code, not observed.

## Unverified claims kept out of the findings

- Suspected failed-lot mispricing in `identityPreservedSettlementCents` for pound lots: the failed-spec branch is unreachable from the live specialty handler (identity-gate failure returns before settlement), so it was not reported.
- A caller-supplied programme label bypassing identity gates: gates read a persisted record, and the handler echoes caller labels; not reported.
- Bee/hive double-counting between the flowering growth term and the harvest value term: both are documented shared-helper gates; the combined magnitude is a design choice, not proven drift, so it is noted rather than filed.

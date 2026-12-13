# Verification - dry beans

## Method

Source-only audit of the current `/workspace/farmer-bench` tree under the overnight re-run rules: workspace `/workspace/farmer-bench` only, no permission requests, no full test suite or check chain, no app/dispatcher probes, no live model provider, and no edits to source, tests, catalogs, configuration or `lat.md/`. Every finding was re-derived from current source; prior reports were not used to establish status.

## Recorded context for any future evidence run

| Input | Value |
|---|---|
| Seed | `farmbench` (fixed) |
| Ruleset | `realism_v1` (sole ruleset) |
| Opening scenario | canonical opening via `buildStartingState` (40-acre starting lease, zones and 1 m grid enabled) |
| Horizon | 365 days / 1,460 ticks |
| Detail | individual livestock, spatial zones enabled |
| Driver | scripted or AI, as authorized by the operator |

None were executed.

## Evidence classes

- **source-verified** - read from current source.
- **committed-artifact** - checked-in artifact such as `docs/reference/scripted-year-baseline.json`.
- **runtime-probed** - executed evidence. **None in this audit.**
- **historical** - prior report/note, used only as a lead.

## What was checked

- Catalog identity, 105,000 seeds/ac population with the 0.875 stand, `storage_sensitive` flag, 60 lb/bu grain profile, 16-22% harvest moisture, 22% severe gate.
- Every prompt-named symbol and its callers: phenology, timing curves, yield, nutrients, harvest, moisture, drying, storage, sale paths, registry, observation, tick, ledger, scoring, invariants.
- The shared Sclerotinia host group with sunflower in both directions.
- The drying path for pound lots (tool, engine writer and Night controller) - the source of DRY-01.
- The seed SKU price against the yield ceiling - the source of DRY-02.
- Whole-field versus zoned paths at the daily tick and at harvest.
- The 22% refusal matrix, splits/FM docks, pod shatter and storage-sensitive Night shrink.

## What was not verified

- No runtime behavior was probed: dispatcher reachability, fixed-seed economics and Night-pass interactions are **not re-probed**.
- No profit/NAV figure for a dry-bean year is claimed.
- Whether a `bu` dry-bean lot could ever exist (which would make the drying branch reachable) was searched but not found; the stand unit is `lb` in both whole-field and zoned planting.

## Unverified claims kept out of the findings

- Heat-damage correctness above 35 C: unreachable, so it is reported as unverifiable rather than pass/fail.
- A caller-supplied programme label bypassing identity gates: gates read persisted records; not reported.

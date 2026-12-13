# Verification - pumpkin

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

- Catalog identity, seed population (5,250 seeds/ac), the strong pollination flag, the contract gates, the day-160 final date and the produce holding profile (10-13 C, 70-75% RH, 168-336 h, chilling below 10 C).
- Every prompt-named symbol and its callers: phenology, timing curves, yield, nutrients, harvest, moisture, drying, storage, sale paths, registry, observation, tick, ledger, scoring, invariants.
- Whole-field versus zoned paths, both at the daily growth tick and at harvest settlement.
- Hand-harvest labour binding, produce grading, cool-holding decay and the strict contract sale gate versus its observation readout.
- Water-stress Ky coverage, RMA profile coverage, uptake baseline coherence and market quote units.

## What was not verified

- No runtime behavior was probed: dispatcher reachability, fixed-seed economics and Night-pass interactions are **not re-probed**.
- No profit/NAV figure for a pumpkin year is claimed.
- Hive and hand-labour economics are source arithmetic only.

## Unverified claims kept out of the findings

- A pumpkin feed/compost diversion branch: none exists; direct/spot and donation/disposal outlets cover the lawful exits, so it was noted rather than filed.
- Chilling-injury persistence across a sale: the Night branch writes `chillingPct` and grade `chilled`, and the sale reads the grade; no separate settlement check was claimed.

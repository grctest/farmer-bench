# Verification — genetics-projection farmer

## Commands used (seed 1, no provider)

All probes used the play CLI with no model provider:

```sh
bun src/farmbench/cli.ts play --seed 1 --max-tool-names 1 \
  --commands '["call {\"name\":\"get_herd_status\",\"args\":{\"herdId\":\"H-001\"}}", ... ,"quit"]'
```

Probes actually executed:

1. `get_genetics {herdId:"H-001"}` -> `OK` (projection readout).
2. `get_genetics` with `maxPairs: 5` -> `VALIDATION_ERROR` (additional properties).
3. `get_genetics` with `cullRate: 0.5` -> `VALIDATION_ERROR`.
4. `get_genetics` with `cull_rate: 0.5` -> `VALIDATION_ERROR`.
5. `get_genetics` with `maxPairs: -1` -> `VALIDATION_ERROR` (schema, before the handler).
6. `get_genetics {herdId:"H-001", sires:[{id:"S-1"}]}` -> `VALIDATION_ERROR`.
7. `get_genetics {herdId:"H-001", cursor:0, limit:5}` -> `OK`.
8. `manage_livestock {action:"mating_plan", herdId:"H-001", sires:[...], dams:[...], maxPairs:200}`
   -> `VALIDATION_ERROR {reason:"genetics requires sire and dam candidates"}`.
9. Sequence `get_herd_status` -> `get_nav_breakdown` -> `get_genetics` -> `get_herd_status` ->
   `get_nav_breakdown`: head 60 both times; `totalCents` 22,511,000 both times;
   `components.livestock` 48,000 both times.

## Verified from source

- `projectHerdStructure` callers: only `replacementPressureView`; that view is called only at
  `observe-views.ts:1088`.
- `selectMatings` callers: only `matingRecommendations`, reached only from read-only tool
  actions.
- `survivorsAfterDays` callers: only `cohortSurvivorProjection`; no import anywhere else.
- `advanceHerdForTick` callers: only `livestock.ts:579`.
- Birth/mortality head writes are inside `advanceHerdForTick`; genetics ledger appends come from
  the detail tick and cohort helper.
- `sireGrowthProjection` readers: invariants and the advisory observation only.

## Not verified / not re-probed

- A multi-day or multi-year tick comparison (runtime not re-probed; source-verified instead).
- Any herd with a non-empty genetics ledger (the opening layer flock has none), so
  `selectMatings` with ledger candidates and the `maxPairs` `RangeError` path were not
  executed; G-3 is source-verified only.
- No test suite, benchmark, coverage or live provider was run, per the brief.

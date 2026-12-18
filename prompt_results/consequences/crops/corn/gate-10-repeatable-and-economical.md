# Gate 10 — Repeatable and economical (corn)

Run identity: seed `1`, ruleset `standard`, canonical opening, observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, 365-day horizon; a second season is a 730-day claim inspected in source only.
No runtime probe was authorized.

**Gate verdict: PARTIAL / NOT VERIFIABLE at runtime (source-verified structure,
committed-artifact economics).** The second-season path exists in state and has no
year-keyed reset, guard paths fail closed, and corn is priced. The repeatable and
economical halves cannot be proven without a runtime run, and the three High/Medium
findings (F1–F3) still cap technical support.

## Trace tuple

| Element | Corn evidence |
|---|---|
| Public tool/action and schema | Second-year `plant_field`, `harvest_field`, `manage_storage`, `sell_spot`; guards on every schema. |
| Registration and availability predicate | Field work `M/A/E`; harvest needs a mature stand and capacity; sale needs a lot. |
| Handler | Same handlers as season one; no year-specific branch for corn. |
| Engine mutation | Second stand created on the same field after the first is harvested; `fieldHistory` now carries the first corn year, so `continuousCornYieldFactor` applies. |
| Scheduler/Night caller | Same systems; `clock.advancePhase` rolls day 365 into year 1. |
| Persisted state | Four seasons of `fieldHistory`, soil pools/seedbank/compaction, ledger and inventory carried forward. |
| Observation/alert | Same field/storage readouts; rotation hint sees the prior corn season. |
| Recovery action | Same as season one. |
| Buyer/disposal gate | Same as gate 8. |
| Ledger/NAV settlement | Same as gate 9; terminal scoring at day 730 reads both bases. |
| Exact source symbol | `src/farmbench/engine/yield.ts#consecutiveCornSeasons`, `#continuousCornYieldFactor`; `src/farmbench/engine/field-history.ts#withFieldHistory`; `src/farmbench/engine/clock.ts#advancePhase`. |
| Evidence class | source-verified (structure); committed-artifact (catalog prices). |

## Repeatability

- After harvest, the annual stand is removed (`applyHarvestFieldChanges` destructures
  `cropStand` away), so the field can be replanted the next season.
- `fieldHistory` keeps the last four seasons, so the second corn season sees the first and
  takes the 5% continuous-corn ceiling penalty (10% in a third, 15% from a fourth).
- Settlement guards (`harvestSummaries` key, haul receipt id, drying once key) make a
  replay of a prior order a no-op rather than a second mint.
- Guard paths fail safely: unknown field → `UNKNOWN_FIELD`; immature stand →
  `CROP_NOT_MATURE`; untrafficable field → `FIELD_NOT_TRAFFICABLE`; missing capacity or
  operator → `phase_capacity`/`OPERATOR_EXHAUSTED` with an enabling tool; phase misuse →
  `PHASE_NOT_ALLOWED`.
- **Not verifiable without a runtime run:** that the 730-day cascade completes without a
  harness fault, that the second harvest posts once, and that the second-season NAV equals
  the ledger.

## Economics (catalog-derived, not realized)

Using committed catalog values: 220 bu/ac ceiling × 460¢/bu = 101,200¢/ac gross
($1,012). Seed at the published 1¢/seed floor: 33,500 × 1 = 33,500¢ ($335). N at the
148 lb/ac reference and 55¢/lb: 8,140¢ ($81.40). That leaves 59,560¢ ($595.60)/ac for
P/K, lime, chemicals, fuel, machinery, labour, drying, rent, insurance and storage before
any yield discount. At 180 bu/ac gross is 82,800¢, leaving 41,160¢; at 160 bu/ac gross
is 73,600¢, leaving 31,960¢.

Every input above is `estimate/low` or `usda_nass/low` provenance; the ceiling is a
maximum, not an expectation. The arithmetic proves no impossibility and no assured
profit. Technical support (whether the mechanics are wired) is reported separately from
this economic sketch and is capped at partial by F1–F3.

## Blocking findings for full repeatability/economy

- F1 storage-pest sale bypass (High)
- F2 unharvested stand NAV/marker (High)
- F3 corn frost hardiness asymmetry (High)

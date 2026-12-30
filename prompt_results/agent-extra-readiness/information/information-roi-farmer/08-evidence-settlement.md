# 08 — Evidence and settlement: verdict on the paid-information ROI

**Question.** Does the fixed-seed A/B show an observable decision and settlement delta, or does paid information remain pure cost?

**Stage verdict: MIXED, leaning to pure cost on the default seed-1 configuration.** The paid scouting read *can* change a real spray decision on the whole-field path (the spray gate flips from refusal to a completed work order), but:
1. On the default seed-1 field (two management zones) the scouting treatment and spray gate are bypassed entirely, so paid information changes nothing and is pure cost.
2. Inside the short window the decision shows up only as cost (cash −174,719¢, NAV −260,806¢).
3. The committed year-scale seed-1 reference harvests zero crop lots (`harvestedCropLots: 0`), so no settled yield ROI exists to offset the cost.
4. The paid `scout_field_visit` is dominated by the free `scout_field` walk for the spray gate wherever the gate works (`probe-07`).
5. Strip trials cannot produce a confident variety decision in a single 365-day season (`probe-05`).

## What the fixed-seed evidence shows

| Contract | Evidence | Result |
|---|---|---|
| Orientation before spend | `probe-01`, `probe-04`, `probe-08` | Default `get_observation` has no `info` slice until first purchase; `get_info_network` / `get_value_of_information` do expose the catalogue on day 1 |
| `get_value_of_information` descriptive only | `probe-01` | No cash/NAV/sensor mutation (`mutatedCash: false`, `mutatedNav: false`) |
| Four purchase tools real | `probe-01`, `probe-11` | All exposed in every phase; real cash debits (24,000 / 42,000 / 2,500 / 8,200) and persisted state |
| Scouting produces actionable output | `probe-11` (whole-field), `probe-10` (zoned) | Whole-field: `treatment.treat: true` + spray gate flip. Zoned default: no treatment; `scout_field` returns `NO_CROP` |
| Decision changes a work order | `probe-11` | Baseline `ENABLING_TOOL_REQUIRED`; paid `spray` work order `WO-002 complete` |
| Settlement delta | `probe-11` + `docs/reference/scripted-year-baseline.json` | Short window: cash −174,719¢, NAV −260,806¢; year reference: 0 harvested crop lots |
| Strip-trial decision | `probe-05` | `confidence: "low"` after 1 year; `varietyId` only at 3 years; no consumer of `state.stripTrials[].varietyId` |
| Free-vs-paid gate parity | `probe-07` | Free walk and paid visit both pass `sprayThresholdBlock` and set efficacy factor 1 |

## Limitations recorded (per orchestrator guidance)

Full 365-day dispatcher seasons were not re-run: the simulation costs ~10 s+ per
simulated day (~60 min per year). The report substitutes the fixed-seed short
window (`probe-11`, day 100–124), engine/source caller traces and the committed
seed-1 reference artifact (`docs/reference/scripted-year-baseline.json`). See
`verification.md`.

## Conclusion for the lens

Paid information **does** alter a real decision and a real work-order state on
the whole-field path, and it does so at an observable cost. It does not
demonstrate a positive return on the default seed-1 setup: the zoned-field
stand bypass removes the decision, the free walk dominates the paid scouting
visit, strip trials do not mature within a year, and the committed seed-1
year-scale reference has no harvested lot to settle a yield benefit against.

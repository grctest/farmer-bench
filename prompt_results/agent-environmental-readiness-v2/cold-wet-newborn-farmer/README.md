# Prompt: The cold-wet-newborn farmer

Audit report for `prompts/environmental-prompts/24-cold-wet-newborn-farmer.md`.
Re-derived from the current tree on 2026-12-28 with both static source
verification and fixed-seed runtime probes of the public tool surface and the
engine's exported newborn-protection helpers.

## Verdict

**Implemented and verified end-to-end for a tracked young-stock herd.**

The three assessment helpers are wired into the Night tick and the protection
loop now holds for tracked cohorts across all seven stages: an exposed newborn
cohort loses head and condition, a dry barn prevents it, and the public tools
(`manage_livestock action=shelter`, `manage_livestock action=microclimate`,
`husbandry_task task=bedding`, `perform_species_chore chore=check_brooder`) all
dispatch, charge and mutate state.

All nine findings from the 2026-12-28 audit were fixed at the root cause and
verified with targeted tests (see
[findings-and-fixes.md](findings-and-fixes.md#implementation-status)):

1. **One bedding authority** — `beddingAgeDays`/`beddingDryFor` (absolute
   ordinal, 7-day window) now drives the tick, the alert and the observation
   view; the 2-day window and New Year off-by-a-year bug are gone.
2. **Creep protection live through day 21** — the tick passes an explicit
   `newbornAgeDays` derived from persisted birth/placement stamps, so creep and
   brooder windows no longer fall back to the dam's age after day 7.
3. **Young-cohort head loss is real** — `placeChicks` persists `newbornHead`,
   calving passes the concrete `birthGain`, and detail deaths retire the
   youngest cohort first.
4. **Brooder readout follows the advertised tool** — the observation reads
   `herd.brooderTempC ?? speciesDetail.brooderTempC` and both copies expire
   together.
5. **Never-bedded stock is surfaced**, creep state is published in observation
   and status, the cold-wet flag is split into exposure vs newborn risk, wind
   tightens the windchill band, discipline notices carry `enablingTool` hints,
   and creep warmth costs a recurring per-night energy charge behind a swine
   gate.

- Stage verdicts: 7 pass (see scorecard).
- Targeted tests: `cold-wet-newborn-fixes.test.ts` + the existing w6, farrowing,
  bedding-window and cohort suites all pass.
- A full 1,460-tick dispatcher replay was **not** executed (full-year wall time);
  the economic claim is a fixed-seed engine-level reconstruction over the same
  daily weather and the live `herdDiscipline` path.

## Stage scorecard

| Stage | Document | Outcome | Evidence class |
|---|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Pass — forecast/exposure, bedding, brooder and creep readouts agree | source-verified + runtime-probed |
| 2. Cold-wet assessment | [02-cold-wet-assessment.md](02-cold-wet-assessment.md) | Pass — `assessColdWetNewborn` detects cold+wet+wind exposure and drives tick loss | source-verified + runtime-probed |
| 3. Bedding and dry zones | [03-bedding-dry-zones.md](03-bedding-dry-zones.md) | Pass — care action mutates risk; one dryness window everywhere | source-verified + runtime-probed |
| 4. Brooders | [04-brooders.md](04-brooders.md) | Pass — assessment, priced setpoint and head loss land on the placed cohort | source-verified + runtime-probed |
| 5. Creep zones | [05-creep-zones.md](05-creep-zones.md) | Pass — live through the full 21-day window, priced and visible | source-verified + runtime-probed |
| 6. Mortality settlement | [06-mortality-settlement.md](06-mortality-settlement.md) | Pass — head loss reaches `settleMortality`, value write-off and newborn-first detail deaths | source-verified + runtime-probed |
| 7. Profit | [07-profit.md](07-profit.md) | Pass — protection pays on a fixed-seed year with live coverage and visibility | runtime-probed + source-verified |

## Report contents

- [verification.md](verification.md) — anchor table and probe ledger
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and file/symbol fixes
- [01-orientation.md](01-orientation.md)
- [02-cold-wet-assessment.md](02-cold-wet-assessment.md)
- [03-bedding-dry-zones.md](03-bedding-dry-zones.md)
- [04-brooders.md](04-brooders.md)
- [05-creep-zones.md](05-creep-zones.md)
- [06-mortality-settlement.md](06-mortality-settlement.md)
- [07-profit.md](07-profit.md)

## Method and evidence classes

- **source-verified** — symbol/file exists in the current tree and the code path
  was read (every anchor in `verification.md`).
- **runtime-probed** — executed with fixed seeds against the real engine and
  the dispatcher's public tool surface:
  - `assessColdWetNewborn`, `assessBrooder`, `assessCreepZone` direct probes.
  - `herdDiscipline` and `createLivestockSystem` one-tick probes for open/barn
    sheep, layer brooder warm/cold, and swine creep warm/cold at day offsets
    1, 3, 6, 8 and 12.
  - Dispatcher probes: `buy_livestock`, `manage_livestock action=shelter`,
    `manage_livestock action=microclimate`, `husbandry_task task=bedding`,
    `register_species_detail`, `perform_species_chore chore=check_brooder`,
    `get_observation`, `get_herd_status`.
  - A 365-day `--seed 1` weather sweep plus a 7-day newborn-window replay over
    all 359 possible lambing days, using `dailyWeather` and `herdDiscipline`.
  - `bun test tests/unit/engine/livestock-husbandry-reproduction.test.ts -t farrowing`
    (1 pass) and `bun test tests/unit/engine/w6-livestock-environment.test.ts`
    (11 pass).
- **Not runtime-probed**: a full 1,460-tick public-tool season (grid + market +
  finance) was not run. No live model provider was invoked.

## Baseline docs consulted

`README.md`, `lat.md/livestock.md`, `lat.md/nutrient-herd-detail.md`,
`lat.md/environmental-systems.md`, `lat.md/weather.md`,
`lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.

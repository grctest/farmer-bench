# Verification — swine

## Evidence contract

- Read the committed `lat.md/` implementation map: `lat.md/lat.md` (index),
  `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`,
  `lat.md/environmental-systems.md`, plus `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`,
  `lat.md/tools.md` and `lat.md/glossary.md`. `lat.md/tests/**` and `lat.md/.cache/**` were
  excluded.
- `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and
  `navigation.md` named by the prompt do not exist; their absence is recorded.
- Source-first: animal catalog (`animals.json`, swine row and `manure_facilities`),
  `livestock-constants.ts`, `livestock-ration.ts`, `livestock-husbandry.ts`,
  `livestock-tick.ts`, `livestock-tick-helpers.ts`, `livestock-breeding.ts`,
  `livestock-disease.ts`, `grazing.ts`, `manure-storage.ts`, `compliance.ts`,
  `livestock-processing.ts`, `livestock-sale-gate.ts`, `species-husbandry.ts`,
  `care.ts`, and the swine-relevant tool registries.
- Prior `07-swine` artifacts were read as historical leads and each finding re-checked.

## Source-derived checks performed

| Check | Result |
|---|---|
| Catalog swine row: confinement, four feeds, products `pork/piglet/manure`, purchase age 180, units `0-100 (0-8 sows)` | Confirmed |
| `HERD_HOUSING_CAPS.swine === 100`; `MAX_SOW_HEAD === 8`; sow clamp in buy handler | Confirmed |
| `BUNK_CM_PER_HEAD.swine === 30`; `sizeWater` one space per 20 head for swine | Confirmed |
| Four-component swine ration required (`cattle-grain`, `soy-meal`, `fodder-roots`, `mineral-mix`) | Confirmed |
| Creep-zone and cold-wet piglet head loss reachable in `herdDiscipline` | Confirmed |
| `swineCarcassGradeForHerd` consumed by auction/processor/cull outlets | Confirmed |
| Processor acceptance: clinical sick, quarantined, withdrawal, welfare, weight, slot capacity | Confirmed |
| `penCleaningDueDays` feedlot-only | Confirmed (F-SW-05) |
| Swine absent from `detailKindFor` | Confirmed (F-SW-01) |
| Night swine manure handling charge `1c/head` posted to labor/cash | Confirmed |

## Authorized probe evidence

None. No dispatcher probe was authorized or run; runtime behavior is **not re-probed**.

## Replay and year-boundary assertions (source-derived, not executed)

- Repeated feed/mineral/chore/sale completions are guarded by care stamps, treatment records, lot ids, movement ids and once-keyed ledger entries; a replay cannot double-post the manure handling charge (one Night tick) or the sale book value (lot/head removal).
- Year rollover does not reset `healthPct`, care ages, `feedLot` stamps, `disease`, `quarantineUntilDay`, `treatments`, `tickMortalityDebt`, `manureKg` or `clinicalSick`; they are compared by absolute ordinals.
- A replacement gilt or split lot is a new `HerdState` and does not inherit the sold herd's withdrawal/disease record, while the sold herd itself stays blocked until cleared.

## Explicit non-re-probed statements

- No full test suite, lint, typecheck, `lat check` or check chain was run.
- No app, dispatcher, live model provider or Night simulation was executed.
- Mortality, litter loss, manure mass and 365/730-day outcomes in this audit are source-derived, not measured.

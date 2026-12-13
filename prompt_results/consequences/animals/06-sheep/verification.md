# Verification — sheep

## Evidence contract

- Read the committed `lat.md/` map files relevant to sheep: `lat.md/lat.md` (index),
  `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`,
  plus `lat.md/tool-catalog.md`, `lat.md/tools.md`, `lat.md/tool-plumbing.md` and
  `lat.md/glossary.md` as the current implementation map. `lat.md/tests/**` and
  `lat.md/.cache/**` were excluded.
- Prompt-named files `agent-readiness.md`, `remediation-state.md`,
  `code-quality-improvements.md` and `navigation.md` do not exist in `lat.md/`; their
  absence is recorded rather than substituted.
- Root `README.md` and `CHANGELOG.md` were consulted as project-level context only;
  `plans/`, `deferred/` and old prompt text were not used as current truth.
- Source read first: the animal catalog (`catalog/data/animals/animals.json`), herd state,
  constants, the live tick and helpers, care, grazing, species husbandry, livestock
  husbandry, nutrition, disease, predation, processing, sale gate, market sale paths,
  animal enterprises, and the sheep-relevant tool registries.
- Prior `prompt_results/consequences/animals/06-sheep/` was treated as historical; each of
  its findings was re-checked against current source (see `findings-and-fixes.md`).

## Source-derived checks performed

| Check | Result |
|---|---|
| Catalog sheep row: id `sheep`, housing `pasture`, feed includes `sheep-mineral`, products `lamb/wool/manure`, units `8-80` | Confirmed |
| `HERD_HOUSING_CAPS.sheep === 80`, `WORKING_DOG_CAP === 4` | Confirmed |
| Grazing gain/decay constants and parasite → herd coupling | Confirmed (`grazing.ts`, `livestock-husbandry.ts#parasiteLoadForHerd`, `livestock-tick.ts`:840) |
| Copper constants and dose-dependent assessment | Confirmed (`livestock-nutrition.ts`) |
| Wool clip single authority and bucket consumption | Confirmed (`applyWoolClip` :2037) |
| Sheep carcass grade consumed by auction, processor and cull quote | Confirmed (`registry-livestock-depth.ts`:402, :650; `markets.ts`:1642-1686) |
| Sale gate ordering (clinical → standstill → quarantine → material vector → zone → withdrawal → deadstock → certificate → maturity) | Confirmed (`livestock-sale-gate.ts#livestockSaleGate`) |
| Night callers: paddocks (`livestock.ts`:428), predation/species chores/incidents/herd work (`labor-system.ts`:552-562) | Confirmed |
| Copper tool-path write-off gap | Confirmed (F-01) |
| Wool storage/re-grade absent | Confirmed (F-02) |

## Authorized probe evidence

None. No dispatcher probe was authorized, and none was run. All runtime behavior is
**not re-probed**.

## Replay and year-boundary assertions (source-derived, not executed)

- A repeated shear in the same crop year returns `ALREADY_SHEARED`; a replay with the herd
  stamp missing is caught by the deterministic wool lot id (`applyWoolClip`).
- A repeated copper dose on `(lotId, yearIndex, day)` is skipped by the dose stamp
  (`copperDoseStampKey`, `MAX_COPPER_DOSE_STAMPS` 16).
- A repeated chore in the same phase returns `PRECONDITION_FAILED`; a same-day care task
  stamps but grants no second health credit (`careTaskClaimedThisDay`).
- Care ages, copper withdrawal, quarantine, parasite programme, shear year and mortality
  debt are compared by absolute ordinals and are not reset at year rollover.
- Ledger once-keys (`postOnceKeyedLedgerEntry`) guard the evasion fine; lot-id and
  treatment records guard sales and doses.

## Explicit non-re-probed statements

- No full test suite, lint, typecheck, `lat check` or check chain was run.
- No app, dispatcher, live model provider or Night simulation was executed.
- Mortality rates, price outcomes, welfare scores and 365/730-day trajectories in this
  audit are source-derived and not measured.

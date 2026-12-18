# Consequence audit - swine

Catalog species `swine` (aliases `swine_finish`, `pig`, `hog`) followed source-first from pen
density, water and ration failure through pen-to-pen disease, manure and mortality to condemned
or downgraded pigs, processing refusal and persistent herd state.

## Scope

- Enterprise: `swine` - confinement housing, feeds `cattle-grain`/`soy-meal`/`fodder-roots`/
  `mineral-mix`, products `pork`, `piglet`, `manure`, purchase age 180 days, cap 100 head
  (0-8 sows), per the committed catalog row
  (`src/farmbench/catalog/data/animals/animals.json`).
- Coupled systems audited only as they touch swine: pens/housing, stock water, manure facilities
  (`facility_swine_finisher_small`, `_commercial`, `facility_swine_nursery_standard`), MMP
  compliance, processors, live/cull buyers, ledger and NAV.
- Aliases are label variants only. Herd ids in this report are `HerdState.id` values allocated
  from persisted state (`allocateHerdId` / `herdIdHighWater`), never invented.

## Run identity

| Field | Requested default | Source-resolved truth in this build |
|---|---|---|
| Seed | `1`; repeats `2` and `3` specified, not executed | Draws are seed-addressed per stream (`src/farmbench/core/rng.ts#uniform`); no runtime probe was authorized, so no seeded outcome is claimed |
| Ruleset | `standard` | `realism_v1` only: `src/farmbench/engine/run-config.ts#resolveRunConfig` always resolves `rulesetId: 'realism_v1'`; `standard` is not a resolvable label in this build |
| Opening scenario | canonical opening | `src/farmbench/engine/scenario.ts#buildStartingState`: one layer herd `H-001`; swine must be bought |
| Observability | `full` | `full` is a supported observability tier |
| Livestock detail | `herd` | `src/farmbench/engine/run-config.ts#resolveLivestockDetail` defaults to `individual`; `herd` is this audit's requested view of the same state |
| Perturbation | `baseline` | `baseline` |
| Difficulty | `standard` | `standard` |
| Stance | `pragmatist` | Prompt stance only; not engine state |
| Horizon | 365 days; 730 for persistent herd/carcass state | 4 phases/day; year rollover is `day 365 -> 1` with `yearIndex + 1` |

Runtime behavior was **not** re-probed. No probe was authorized, so no dispatcher call, test,
lint, typecheck, `lat check`, full check or live provider was run.

## Evidence classes

- **source-verified** - read in current `src/farmbench/**` in this session.
- **committed-artifact** - catalog JSON, `lat.md/` design docs, root README/CHANGELOG.
- **runtime-probed** - none in this audit (not authorized).
- **historical** - prior `prompt_results/` reports, used only as leads.

A helper, constant, notice or schema with no live caller is not counted as an implemented
consequence; where a capability exists only as an uncalled helper it is reported as a gap.

## Overall verdict

**Partially functional.**

### Technical support - partial

Wired and source-verified: buy/feed/water/breed/sell/process/cull through the registry; the
Night livestock tick with density, thermal, disease, mortality-debt and manure accrual; sow
gestation and farrowing; creep and cold-wet assessments; the dedicated pork carcass grade at the
processing outlets; the authoritative sale gate (standstill, quarantine, withdrawal, clinical
sickness, deadstock, certificate); processor capacity and welfare floors; the manure
application/MMP authorities; and the once-posted ledger settlement.

Broken or missing seams (details in `findings-and-fixes.md`): the first farrow with an unset
creep zone kills a quarter of the whole herd, not a quarter of the litter (SW-01); manual birth
tools reset the dam's age and open a nightly creep/cold-wet loss loop (SW-02); processed pork
lots lose their carried welfare score at sale (SW-03); water `test` accepts caller nitrate and
`treat` changes nothing (SW-04); `remove_manure` prices from caller `storageDays` (SW-05); the two
live cull outlets disagree on welfare (SW-06); the hidden `processor_delivery` outlet accepts
unweighed swine and leaks future slot capacity (SW-07); the sow/nursery role resolver has no
caller (SW-08); manure overflow reaches no field, water or neighbour (SW-12); pen structure
condition is inert (SW-13).

### Economic support - partial; viability negative for buy-finish-sell

Every outlet prices and settles through the ledger, but the catalog economics do not close for a
buy-finish-sell cycle. Source-derived (provisional catalog values, cents): buy 100 swine at
30,000/head = 3,000,000 plus 3-day starter feed; all exits are far below book - live/cull ~13,200
(unweighed, 100 kg default x 165 c/kg x 0.8 condition) to ~19,300 (weighed 146 kg), processor pork
~17,900/head (322 lb x 0.74 dressing x 75 c/lb, grade A), piglet 5,000/head. Processing or selling
therefore realizes a large negative margin against the 30,000/head book value, and NAV falls by
the difference. The enterprise is only defensible if the herd is treated as a capital asset that
produces piglets/manure, and even then the current piglet and manure revenues do not cover the
purchase price. This is a calibration finding, not a settlement failure: the ledger stays
balanced.

## Coverage caveats

- No runtime evidence: seeded infection, death, grade and fine outcomes are not claimed as
  observed, only as source-derived paths.
- The natural-farrow creep bug and the manual-birth loop are derived from the exact call order in
  `advanceHerdForTick`; a runtime probe with an authorized seed would be the confirming step.
- Prior swine reports are historical leads; see `Resolved since prior audit` in
  `findings-and-fixes.md`.

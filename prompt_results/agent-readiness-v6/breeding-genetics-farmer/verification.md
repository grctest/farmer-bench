# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree for `prompts/scenario-prompts/47-breeding-genetics-farmer.md`.

## Method and boundaries

- Read all non-test top-level `lat.md/*.md` pages (59 files), root `README.md`
  and `CHANGELOG.md`; treated `lat.md/tool-catalog.md`,
  `tool-plumbing.md` and `tools.md` as the implementation map.
- No `bun test`, full check chain, live model provider, source edit, test edit,
  catalogue edit, config edit or `lat.md/` edit was performed.
- **No fixed-seed public-dispatcher probe was executed** (no explicit operator
  authorization). No claim below is `runtime-probed`; all behavioural findings
  are `source-verified`.
- Pure module imports / `validateToolArgs` schema evaluations were used to
  confirm the exported schema behavior described below; these are static
  schema checks on current source, not a dispatcher or Night run.

## Declared evidence frame

| Field | Value | Source |
|---|---|---|
| Ruleset | `realism_v1` | `src/farmbench/engine/run-config.ts#resolveRunConfig` |
| Livestock detail | `individual` | `src/farmbench/engine/run-config.ts#resolveLivestockDetail` |
| Opening scenario | canonical opening: cash 10,000,000 c, one field, `H-001` = 60 layers, no breeding herd | `src/farmbench/engine/scenario.ts#LIVESTOCK` |
| Horizon | 365 days / 1,460 ticks | prompt |
| Seed | none run (no probe authorized) | — |

## Source symbol anchors

All 46 symbols named by the prompt resolve in their cited files. "Exported" is
`yes` for the two handler helpers that are internal but reachable via their
handlers — non-export is not a defect; the handlers are invoked through
`manageLivestock`.

| Anchor | File | Symbol | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `registry.ts#TOOL_REGISTRY` | yes | yes | yes | 13 |
| `registry.ts#providerVisibleTools` | yes | yes | yes | 10 |
| `registry.ts#availableToolsForState` | yes | yes | yes | 5 |
| `registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | yes | 5 |
| `input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 7 |
| `tool-validation.ts#validateToolArgs` | yes | yes | yes | 3 |
| `registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | 8 |
| `dispatcher.ts#invokeTool` | yes | yes | yes | 40 |
| `advanced-systems.ts#advancedSystemsToolEntries` | yes | yes | yes | 4 |
| `registry-livestock-depth.ts#getGeneticsStatus` | yes | yes | yes | 4 |
| `registry-livestock-depth.ts#manageLivestockDepth` | yes | yes | yes | 3 |
| `livestock-genetics.ts#selectMatings` | yes | yes | yes | 4 |
| `livestock-genetics.ts#selectionIndex` | yes | yes | yes | 4 |
| `livestock-genetics.ts#inbreedingCoefficient` | yes | yes | yes | 9 |
| `livestock-genetics.ts#pedigreeInbreedingPct` | yes | yes | yes | 5 |
| `registry-livestock-husbandry.ts#breedLivestock` | yes | yes | no (internal) | 2 |
| `livestock-breeding.ts#breedingReady` | yes | yes | yes | 5 |
| `livestock-breeding.ts#advanceHerdGestation` | yes | yes | yes | 4 |
| `advanced-reproduction.ts#advancedReproductionToolEntries` | yes | yes | yes | 3 |
| `advanced-reproduction.ts#scheduleSyncProtocol` | yes | yes | yes | 3 |
| `advanced-reproduction.ts#advanceReproductionNight` | yes | yes | yes | 3 |
| `advanced-reproduction.ts#transferEmbryo` | yes | yes | yes | 3 |
| `livestock-ration.ts#conceptionProbability` | yes | yes | yes | 10 |
| `livestock-genetics.ts#resolveCalvingGenetics` | yes | yes | yes | 5 |
| `livestock-genetics.ts#geneticsBookValueAdjustment` | yes | yes | yes | 5 |
| `livestock-cohorts.ts#appendGeneticsRecord` | yes | yes | yes | 12 |
| `livestock-cohorts.ts#GENETICS_LEDGER_CAP` | yes | yes | yes | 2 |
| `livestock-cohorts.ts#ensureIndividuals` | yes | yes | yes | 7 |
| `livestock-cohorts.ts#expressEpd` | yes | yes | yes | 2 |
| `livestock-cohorts.ts#saleGateForHerd` | yes | yes | yes | 9 |
| `livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | 13 |
| `livestock-husbandry.ts#arrivalStandstill` | yes | yes | yes | 10 |
| `livestock-breeding.ts#defaultCullPriceCentsPerHead` | yes | yes | yes | 16 |
| `registry-livestock-sales.ts#sellLivestockProduct` | yes | yes | yes | 9 |
| `registry-livestock.ts#sellLivestock` | yes | yes | no (internal) | 2 |
| `markets.ts#marketsToolEntries` | yes | yes | yes | 3 |
| `advanced-reproduction.ts#advancedReproductionAlerts` | yes | yes | yes | 5 |
| `observe.ts#buildObservation` | yes | yes | yes | 43 |
| `ledger.ts#postLedgerEntry` | yes | yes | yes | 517 |
| `scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 |
| `livestock-breeding.ts#gestationLossProbability` | yes | yes | yes | 2 |
| `livestock-breeding.ts#thiConceptionPenalty` | yes | yes | yes | 2 |
| `livestock-movements.ts#HERD_MOVEMENT_CAP` | yes | yes | yes | 6 |
| `livestock-sale-gate.ts#procedureAdjustedSaleCents` | yes | yes | yes | 4 |

Live-caller checks (by `rg`): `advanceReproductionNight` called from
`labor-system.ts#runNightDomainPasses`; `advancedReproductionAlerts` merged in
`observe-views.ts`; `advanceHerdGestation` called in `livestock-tick.ts`;
`geneticsBookValueAdjustment` called in `registry-livestock-depth.ts` and
`dairyPeakYieldKgForHerd` called in `livestock-tick.ts`; `progress` of
`livestockSaleGate` across six outlet sites.

## Schema-behavior checks (static, source-verified)

Using `TOOL_REGISTRY` + `validateToolArgs` (no dispatcher, no state mutation):

| Call | Result | Consequence |
|---|---|---|
| `get_genetics {cursor:5, limit:10}` | **rejected** (`must NOT have additional properties`) | stage-6 paging unreachable |
| `get_genetics {sires:[{id:'x'}], dams:[{id:'y'}]}` | **rejected** (`/sires must be number`, `/dams must be number`) | caller candidate arrays unreachable |
| `get_genetics {cullRate:0.2}` | **rejected** (`must NOT have additional properties`) | replacement-rate inputs unreachable |
| `get_genetics {herd_id:'H1'}` | accepted | herd filter reachable |
| `manage_livestock {action:'genetics', herd_id:'H1', sires:[...], dams:[...]}` | accepted | mate selection reachable via `manage_livestock` |
| `manage_livestock {action:'breed', herd_id:'H1', method:'ai', semenSku:'premium'}` | accepted by validation (migration schema), but `exportToolSchemas()` for `manage_livestock` does **not** list `method`, `sireId`, `heatDetection`, `nitrogenTankLevelPct`, `breedingSpecies` | provider schema advertises an incomplete argument surface |
| `exportToolSchemas()` `get_genetics` | properties: `action`, `herd_id`, `sires:number`, `dams:number`, `epds:boolean`, `ancestors:boolean`, `maxPairs:number`, `limit:number` | — |

## lat.md references read

`tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `livestock-systems.md`,
`livestock.md`, `nutrient-herd-detail.md`, `finance.md`, `finance-night.md`,
`scoring.md`, `lat.md` and `provenance-integrity.md` — all resolved.

## Prior-finding re-read

- [findings-and-fixes.md](findings-and-fixes.md) was re-derived from current
  source. The prior `F-01`/`F-02` "symbol not exported" notes were removed (they
  were not defects).
- The supplied note's open F-BG-09 ("embryo-donor stamp never cleared") does not
  match current source: `embryoDonorGenetics` is cleared in
  `advanceHerdGestation` (both loss and birth branches) and in `parturition` and
  `assist_birth`. The surviving High defect is F-BG-02 (donor stamp never
  consumed on the live Night birth path).

## Proposed probe (not executed — requires operator authorization)

A minimal fixed-seed public-dispatcher probe would:

1. Create a run with an explicit seed, `realism_v1`, canonical opening, 365-day
   horizon; `buy_livestock` a dairy-cow herd; `get_herd_status` confirm `H-002`.
2. `manage_livestock action=genetics` on the new herd and inspect
   `recommendations` (positive: accepted pair; negative: inbreeding ceiling).
3. `manage_livestock action=breed method=ai semenSku=premium`; advance to Night
   and confirm `breeding{status:'bred',daysBred:>0}` or `CONCEPTION_FAILED`.
4. Advance to day 283; inspect `get_herd_status.detail=individual` for a newborn
   and `get_genetics.ledger` for its record; assert `sireId`/`damId` and
   `inbreedingCoefficient` are populated (currently expected to fail — F-BG-02).
5. `schedule_sync_protocol protocolId='co_synch'` and `'cosynch'` to confirm the
   accepted id and the `UNKNOWN_PRODUCT` refusal for the advertised spelling.
6. `get_genetics cursor=5` to confirm the schema rejection (F-BG-01).
7. `manage_livestock action=parturition` then `breed` to confirm the age reset
   (F-BG-03).
8. `transfer_embryo` twice, then check recipient calving and offspring genetics.

No such probe was run here.

## Summary

| Check | Result |
|---|---|
| Prompt source anchors resolved | 46 / 46 |
| `lat.md` pages read | 59 top-level + README/CHANGELOG |
| Cited files present | 24 / 24 |
| `runtime-probed` claims | 0 |
| Source/test/config/lat.md modified | no |

---

## Implementation verification (2026-12-30)

Commands executed against the current tree (narrow, touched files only):

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-breeding-genetics.test.ts` | **16 pass, 0 fail** (54 expects) — new regression suite for F-BG-01..F-BG-13 |
| `bun test tests/unit/engine/advanced-reproduction.test.ts` | **17 pass, 0 fail** (covers F-BG-04, F-BG-06, F-BG-10, ET donor, semen fee) |
| `bun test tests/unit/w4-genetics.test.ts` | **9 pass, 0 fail** (fixed pre-existing nested `test()`; covers F-BG-01/02/11 inputs) |
| `bun test tests/unit/engine/herd-value-and-cap-fixes.test.ts` | **16 pass, 0 fail** (F-BG-10 growth/NAV seam) |
| `bun test tests/unit/w3-schema.test.ts` | **5 pass, 0 fail** (schema/arg parity after F-BG-01/F-BG-05) |
| `bunx biome check <touched files>` | no new errors; only pre-existing warnings (noShadow/useOptionalChain/formatting of adjacent code) |
| `bun test tests/unit/engine/livestock-cohorts.test.ts` | 15 pass, **1 pre-existing fail** — `herd detail tick is legacy-identical at the herd level` (`scc` 830 vs 115); dairy SCC detail roll-up, not touched by F-BG changes |
| `bun test tests/unit/engine/livestock-husbandry-reproduction.test.ts` | 14 pass, **2 pre-existing fails** — `FEC testing...` and `footbath rotation...`, unrelated to these findings |

### Schema-behaviour re-checks (after fixes)

| Call | Result |
|---|---|
| `get_genetics {cursor:1, limit:2, cullRate:0.2}` | accepted by `validateToolArgs` |
| `get_genetics {sires:[{id:'catalog-sire'}], dams:[{id:'catalog-dam'}]}` | accepted |
| `get_genetics {sires:5}` / `{cursor:-1}` / `{unknownKey:true}` | rejected |
| `manage_livestock` exported schema | includes `method`, `sire_id`, `heatDetection`, `nitrogen_tank_level_pct`, `breedingSpecies`; description lists `genetics`, `mating_plan`, `auction`, `processor_delivery` |

### Golden / reference artefacts

No golden or reference-year artefact was regenerated (not authorised). The
newborn-id year segment (`<herd>-NB<year>-<day>-<n>`) and the preserved
`daysSinceBirth` on manual births are intentional behaviour changes that can
shift deterministic IDs in any golden run that later exercises manual
parturition; no checked-in golden references those paths today.

### Notes on pre-existing state

The working tree already contained prior uncommitted fixes for F-BG-02
(donor/sireId threading), F-BG-04, F-BG-06, F-BG-10 and the F-BG-13 semen fee at
the start of this pass; each was re-verified against current source and tests.
No `lat.md` file was changed.

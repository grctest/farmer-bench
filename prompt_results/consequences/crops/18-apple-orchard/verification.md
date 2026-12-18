# Verification — apple orchard

This folder contains **no runtime-probed claims**. No dispatcher probe, test, lint, typecheck,
`lat check`, full check chain or live provider was run. No fixed-seed public-dispatcher probe was
authorized; the contract's optional probe was therefore skipped and all findings are derived from
current source and committed artifacts.

## Source-derived checks actually performed

All checks are read-only file/symbol inspections under `/workspace/farmer-bench`.

| Check | Source evidence | Result |
|---|---|---|
| `apple` is a block id, not a catalog crop | `catalog/schemas.ts#CROP_IDS:44–62` (17 ids, no `apple`); `#isCatalogCropId:92–94`; `engine/perennial-blocks.ts#isPerennialCropId:264–266`; `#PERENNIAL_PROFILES.apple:114–129` | Confirmed. No annual apple crop id or plant path invented. |
| Profile facts | `PERENNIAL_PROFILES.apple`: label Apple orchard, chillHours 900, dormant 350–70 (wrap), thin 100–160, bearingAgeYears 4, biennialStrength 0.18, targetCropLoadPct 65, establishment 1,800,000¢/ac, prune 24,000¢/ac, thin 32,000¢/ac, 20,000 lb/ac at 45¢/lb | All ten facts verified verbatim. |
| Structure identity and NAV | `blockStructureId:274–276` → `PERENNIAL-<fieldId>`; `establishBlock:480–487` sets condition 100 and resale = `perennialBlockValueCents`; `scoring.ts#structureNavBasisCents:431`, `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5`, `.perennial = 0.85` | Confirmed. |
| Establishment guards | `establishBlock:412–434` (no existing block, no same-year harvest/removal, no pond/stand/enterprise/energy occupancy), cash check `:436` | Confirmed; default opening fails cash check. |
| Care windows and once-only guards | `inWindow:355–357` (wrap), `careSeasonStartYear:366–374`, `pruneBlock:524–535`, `thinFruit:582–587`, `applyBlockWork:612–645` | Confirmed. |
| Owner hours | `tools/registry/perennial-blocks.ts#PERENNIAL_OWNER_HOURS:31–33` = 4/2/2/3/2; `perennialCapacityGate:42–64` cap 12 (`catalog/data/labour/labour.json:25`); `chargePerennialHours:67–87` | Confirmed; advisory when wellbeing seam absent. |
| Factor arithmetic and clamp | `perennialBlockFactor:1466–1515` with ×0.85, ×(1−min(0.25,Δload×0.005)), frost `×(1−min(0.5,injury/100))`, health factor, biennial ×0.82, noise `×(0.97+noise×0.03)`, `round(max(0.6,min(1.2,factor))*1000)/1000` | Confirmed; integer lot quantity at `harvestBlock:1008–1016`. |
| Bearing gate | `harvestBlock:980–999`: `NOT_BEARING`, same-day guard, real-year history guard; field-level `lastPerennialHarvestYearIndex` | Confirmed: 365/730-day runs cannot harvest apple. |
| Yield history bounds | `MAX_BLOCK_YIELD_HISTORY = 4:261`; `recordBlockYield:648–688`; `boundedYieldHistory:906–925`; `backfillSkippedYears:932–959` | Confirmed; advisory rows filtered from mean at `:1497–1499`. |
| Lot settlement and refusal | `sellPerennialFruitLot:1125–1248`: `bushelOnlyLotBlock`, `isFruitInstantSaleBasis`, `FRUIT_REFUSED_GRADES`, `lienSaleGuard`, `INVALID_SALE`, `consumeInventoryQuantity` | Confirmed; one posting, once-only by lot removal. |
| Paid disposal | `FRUIT_DISPOSAL_COST_CENTS = 2_500:337`; `disposePerennialFruitLot:1257–1318`; routes at `community.ts:226`, `value-added-processing.ts:39`, `market-channels.ts:209` | Confirmed; no lien guard in the disposal engine. |
| Removal and salvage | `removeBlock:1325–1463`: structure presence, `lienSaleGuard`, salvage = worn `resaleValueCents`, same-year charge, `fieldHistory` row, `lastPerennialRemovalYearIndex` | Confirmed; salvage at resale basis only. |
| Night callers | `agronomy.ts:1370` → `winterInjuryStampedField`; `finance-system.ts:161` → `structuresWearNight` → `applyStructureConditionWrite` (`machinery.ts:540–552`) | Confirmed live callers. |
| Frost disclosure | `weather.ts#FROST_CROP_HARDINESS_C.apple = −2:78`; `water-rights.ts#FROST_HARDINESS_PROVISIONAL_CROP_IDS:1280–1288` includes `apple`; `blockWinterInjuryPctForCold:733–751` | Confirmed; `frostHarvestGateForField:810` has no caller. |
| Disease seam | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS.apple = 'orchard_replant':1672`; `orchardReplantSuccessorPressure:819–846`; `recordBlockDiseasePressure:790` has no caller | Confirmed replant-only spread. |
| Observation | `perennialBlockAlerts:1648–1785` live in `observe-views.ts:5049` and `get_perennial_status:698`; `perennialBlockView` live in `tools/registry/observability.ts:578–586` and `observe-alerts.ts:3904`; `buildObservation:4013`, `perennialPaybackAlerts:4483` | Confirmed live; disclosure gaps recorded as F15. |
| Ledger integrity | `postLedgerEntry:150–234`, `validatePostingEntries:664–683` (balanced, ≥2 entries, positive safe integers, no duplicate accounts), `accountBalanceCents:418` | Confirmed; zero-salvage removal skips posting rather than throwing. |
| Tool registration | `tools/registry.ts:159` spreads `perennialBlockToolEntries`; `lat.md/tool-catalog.md:160–162` documents shared fractional ordering; `lat.md/tools.md` documents `TOOL_REGISTRY`/`availableToolsForState`/`providerVisibleTools` | Confirmed public reachability; `sell_perennial_fruit` schema gap F12. |
| Prior-report recheck | read `prompt_results/consequences/crops/apple-orchard/{README,findings-and-fixes}.md` and `prompt_results/entity-readiness/perennial/apple-orchard/**` as **historical** only | Every old finding re-derived; one partial resolution (F13 disposal routes), none fully resolved. |

## Committed-artifact checks

- `docs/reference/tools/field-work-19.json#sell_perennial_fruit:105–169`: provider schema advertises
  `lot_id` and unrelated keys, no `required`; the camel `lotId` is accepted only through dispatcher
  alias expansion (`registry-types.ts#TOOL_ARG_ALIASES.lot_id:285`, `registry.ts#aliasExpandedSchema:425–432`).
- `catalog/data/labour/labour.json:25`: `owner_operator.max_hours_per_day = 12`.
- `lat.md/crops.md:142–169`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
  `lat.md/scoring.md`, root `README.md` and `CHANGELOG.md` were read as current implementation-map
  documentation; where docs and source disagreed, **source wins**. The docs correctly describe the
  instant-sale basis and provisional frost disclosure, but do not disclose F1/F13/F15.

## Replay and year-boundary assertions (static, not executed)

1. Care stamps: a prune on day 355 year 0 and a second prune on day 10 year 1 share one
   `careSeasonStartYear`; the second is refused. No code path resets `lastPruneSeasonStartYear`.
2. History: `yieldHistory` is capped at 4; skipped markers are trimmed first by
   `boundedYieldHistory`, so a fresh real harvest cannot be evicted by backfilled skips — but an
   advisory row can still evict the oldest real row (F11).
3. Age: `age = yearIndex − establishedYearIndex + 1` is derived from an immutable establish stamp;
   at day 730 age ≤2, so `NOT_BEARING` is stable.
4. Structure wear: every `clock.day % 30 === 0` night lowers condition 0.5 and recomputes resale from
   the stamped `fullResaleValueCents`; `computeNav` prices full basis minus one write-down, and
   `removeBlock` salvages the worn resale — no NAV compounding across replay.
5. Ledger: duplicate calls are stopped by state guards before posting; `postLedgerEntry` validates
   balance and positivity; `scoreFarmRun` shares one fold for identical states, so a replayed
   snapshot cannot pick a different basis.
6. Unharvested status: a bearing year with no harvest has no lot, no posting and (in current source)
   no persisted skip marker until a later harvest writes it via `backfillSkippedYears`.

## Explicitly not re-probed

- No seed `1`/`2`/`3` dispatcher run was executed; no hashes, tool-call transcripts or state snapshots
  were produced. Seeds `2` and `3` are contract requirements that were **not** exercised; no seed
  variation claim is made.
- No `realism_v1` run was executed; frost-pocket seams were read only at source level
  (`blockWinterInjuryPctForCold` requires `clock.phase === 'night'`).
- No test command, lint, typecheck, `lat check`, full check chain or provider call was run, per
  operator instruction.
- The grading arithmetic in the gate files is derived from literal source expressions, not from an
  executed harvest; noise-dependent factors are reported as ranges (`0.97..1.0`).

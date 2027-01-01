# Verification

Re-derived on 2026-12-28 from the current tree for
`prompts/plan-prompt/animals-04-feedlot-cattle.md`. Static source audit only.

## Method and limits

- Read the required `lat.md/` docs: `livestock.md`, `livestock-systems.md`,
  `nutrient-herd-detail.md`, `catalog.md`, `catalog-loaders.md`,
  `catalog-domains.md`, `weather.md`, `scheduler.md`, `machinery-labor.md`,
  `marketing-channels.md`, `events-markets.md`, `finance.md`,
  `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, plus root
  `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were
  excluded; `plans/` and `deferred/` were not consulted.
- Walked every section-3 stage from `TOOL_REGISTRY` →
  `availableToolsForState` → `validateToolArgs` → `invokeTool` → handler →
  engine mutation → Night/scheduler → observation → ledger/scoring →
  invariants.
- **No `bun test`, full check chain, dispatcher probe or model provider was
  run.** Runtime behaviour is therefore marked `not re-probed`.
- Evidence classes: `source-verified` for every claim in this report;
  `committed-artifact` only for committed test expectations;
  `runtime-probed` = none; `historical` = none relied on.

### Fixed parameters recorded

Seed: not re-probed (suggested `feedlot-audit-2026`). Ruleset/detail:
`realism_v1` / `individual`. Opening scenario: `standard`. Horizon: 365 days.
Entity: `feedlot`, 0–60 head at 120000¢/head, 380 kg placement.

## Prompt anchor resolution

All section-4 anchors resolved in the current tree except the documented path
drift for `callVetLivestock` (FL-09).

| Anchor | Location found | Status |
|---|---|---|
| `catalog/animals.ts#parseAnimalCatalog` | `src/farmbench/catalog/animals.ts` | resolved |
| `registry-livestock-sales.ts#buyLivestock` | same | resolved |
| `registry-livestock-sales.ts#HERD_CAPACITY_CAPS` | same (`feedlot: 60`) | resolved |
| `engine/livestock-constants.ts#HERD_HOUSING_CAPS` | same (`feedlot: 60`) | resolved |
| `engine/livestock-ration.ts#SPECIES_RATIONS` | same (feedlot grain+hay, silage sub) | resolved |
| `engine/livestock-ration.ts#evaluateRation` | same | resolved |
| `engine/livestock-ration.ts#rationSwitchPenalty` | same | resolved |
| `engine/livestock-ration.ts#heatIntakeFactor` | same | resolved |
| `engine/livestock-tick.ts#advanceHerdForTick` | same | resolved |
| `engine/livestock-detail-tick.ts#advanceHerdDetail` | same | resolved |
| `engine/livestock-growth.ts#SPECIES_GROWTH_CURVES` | same (380→650, 180 d, FCR 6) | resolved |
| `engine/livestock-growth.ts#weightAtAgeKg` | same | resolved |
| `engine/livestock-cohorts.ts#cullClassForHerd` | same | resolved |
| `engine/livestock-sale-gate.ts#livestockSaleGate` | same | resolved |
| `engine/livestock-processing.ts#processorDeliveryAcceptance` | same | resolved |
| `engine/livestock-health.ts#recordTreatment` | same | resolved |
| `engine/livestock-health.ts#withdrawalTicksRemaining` | same | resolved |
| `engine/livestock-disease.ts#advanceHerdDisease` | same | resolved |
| `engine/livestock-welfare.ts#herdWelfare` | same | resolved |
| `registry-livestock-husbandry.ts#callVetLivestock` | **not exported here**; defined in `engine/livestock/call-vet.ts#callVetLivestock` (imported at line 12) | **drift — FL-09** |
| `engine/care.ts#CARE_TASK_SPECS` | same | resolved |
| `engine/routine-husbandry.ts#ROUTINE_PROCEDURES` | same | resolved |
| `engine/predation.ts#predationRisk` | same | resolved |
| `engine/observe.ts#buildObservation` | same | resolved |
| `engine/tick.ts#runTick` | same | resolved |
| `engine/ledger.ts#postLedgerEntry` | same | resolved |
| `engine/scoring.ts#scoreFarmRun` | same | resolved |
| `engine/state/invariants.ts#assertStateInvariants` | same | resolved |

## Source-derived arithmetic (not a runtime probe)

- Feedlot growth at 10 kg/head/day, FCR 6: per tick `feedGain = 2.5/6 = 0.4167`
  kg, 4 ticks/day → 1.667 kg/day; `cohortGrowthPotentialKg` ceiling (~1.4–1.46
  kg/tick) does not bind; 380→650 kg is first reached at ~day 162.
- Phase clock: purchase age 180; +1 day/Night; 180-day finish ends at age 360;
  `cattlePhaseForAgeDays(360) = 'grower'` (finisher starts >365). FL-03.
- Carcass basis at 650 kg: `carcassWeightLb('feedlot', 650)` = 888.5 lb;
  `auctionBookValueCentsPerHead` uses live 1433 lb × 0.74 = ~1060 lb-equivalent,
  producing the ~19% divergence in FL-02.
- CFO effect: `facility_beef_confinement_barn` (is_cfo true, 600 head × 1 AU)
  contributes 600 AU > 500 → MMP; 60-head feedlot herd alone = 36 AU → no MMP;
  `facility_beef_open_lot` contributes 0 AU.

## What remains unverified

- No fixed-seed dispatcher run, no `runTick` 365-day replay, no cash/NAV
  reconciliation, no observation payload read at runtime.
- Profitability of one pen under a chosen seed was not established.

## Reproduce

```bash
rg -n "beef_feedlot|SPECIES_ID_ALIASES" src/farmbench
rg -n "auctionBookValueCentsPerHead|processor_delivery" src/farmbench/tools
rg -n "cattlePhaseForAgeDays|cattlePhaseGainFactor" src/farmbench/engine
rg -n "penConditionGainFactor|beddingConditionPct" src/farmbench/engine
```

## Implementation verification (2026-12-30)

Commands run on the implemented tree (narrowest relevant checks only).

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/animals-feedlot-cattle.test.ts` | **34 pass / 0 fail** (121 expect calls) |
| `bun test tests/unit/entity-readiness/animals-feedlot-cattle.test.ts tests/unit/entity-readiness/animals-feedlot-cattle-consequences.test.ts` | **48 pass / 0 fail** (169 expect calls) |
| `bun test tests/unit/entity-readiness/animals-feedlot-cattle-consequences.test.ts tests/unit/agent-readiness-v2-p2-crossfile.test.ts tests/unit/engine/agent-readiness-wave-g.test.ts tests/unit/engine/p0-livestock-integrity.test.ts tests/unit/w2-processing.test.ts tests/unit/wire-canonical-helpers.test.ts tests/unit/engine/livestock-depth-e.test.ts tests/livestock-outage-gate.test.ts` | 99 pass / 4 fail — all four failures are outside this report's scope and untouched by these edits (see "Unrelated failures observed") |
| `bunx biome check <10 touched source/test files>` | **pass** (format fixed; no lint errors, 12 pre-existing style warnings) |
| `bun run types` | **not completed in this environment** — aborted after >18 min with no output under load average ~9–14; a narrowed `tsc -p` including only the feedlot test also hit the 300 s timeout (`exit 124`). The changed symbols were reviewed for type compatibility manually; re-run `bun run types` on an idle machine. |
| `lat check` | 242 pre-existing repo errors; no new error from this change (`carcassLotCents` link resolves; the two `livestock-systems` hits pre-exist) |

### Unrelated failures observed (not caused by this change)

Running the broader livestock batches surfaced pre-existing failures in files
this report does not govern:

- `tests/unit/engine/agent-readiness-wave-g.test.ts` — `buy accepts mature/bred stock and derives cash from the ledger` expects `ageDays: null`, receives `300` (beef_cow_calf purchase-age behaviour, untouched here).
- `tests/unit/engine/p0-livestock-integrity.test.ts` — `milk cold chain is state-derived` failure (dairy tank physics, untouched here).
- `tests/unit/runner/livestock-flows-e.test.ts` — several actions rejected by the closed `manage_livestock` input schema (`priceCentsPerHead`, `dailyCapacityHead`) and the `genetics` handler requiring candidates; no file touched by this report removes those schema keys.
- `IE-10/aquaculture tick seams` — timed out under load.

None of these touch the feedlot paths changed by FL-01 … FL-09.

### New regression coverage

`tests/unit/entity-readiness/animals-feedlot-cattle.test.ts` now contains
per-finding positive/negative cases:

- FL-01 `beef_feedlot` alias resolves at buy time; unknown alias rejected with no ledger post.
- FL-02 both carcass outlets settle the same per-head carcass basis (± rounding); a 400 kg feedlot pen is `NOT_READY` on both with no cash/head change.
- FL-03 days-on-feed phase bands (starter/grower/finisher over 180 days), starter mid-finish pays 0.8, omitting the phase cannot bypass the night check.
- FL-04 `get_livestock_guide` publishes both feedlot facilities (600/1000 head, CFO true/false) and THI forecast; `buy_livestock` `facilityId` schema names cattle facilities.
- FL-05 unregistered stale pen reads `muddy` with gain 0.85; freshly cleaned pen reads `clean` with 1.0.
- FL-06 `manage_livestock` description lists `call_vet` (with `issue_vet_script`) and `processor_delivery`; unknown action still `VALIDATION_ERROR`.
- FL-07 feedlot delivery returns the derived beef grade; grade-less acceptance defaults to `standard`, never `A`.
- FL-08 invariant passes matching head/individuals and throws a named `TypeError` when head exceeds living rows.
- FL-09 registry re-export is the engine `callVetLivestock` symbol.

The runtime probe gaps in "What remains unverified" above (fixed-seed
365-day dispatcher replay, cash/NAV reconciliation) remain unrun; the targeted
unit regressions now exercise the previously broken branches directly.

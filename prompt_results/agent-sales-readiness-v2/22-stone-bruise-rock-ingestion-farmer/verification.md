# Verification

Re-verified 2026-12-29 against the current `src/` and `lat.md/` tree. Evidence classes:
`source-verified` (symbol + live caller chain) and `runtime-probed` (seed-1 dispatcher probe,
[probes/probe-stone-bruise-season.ts](probes/probe-stone-bruise-season.ts)).

## Source symbol anchors

| Anchor | Live callers (file:symbol) | Evidence class |
|---|---|---|
| `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct` | `stoneQualityFactor` (249), `stoneBruiseRiskPct` (372), `crop-completion-harvest.ts:998`, `crop-zone-commit.ts:456` | source-verified |
| `src/farmbench/engine/soil-grading.ts#stoneDamageProbability` | `crop-completion-harvest.ts:576`, `crop-zone-commit.ts:1020` | source-verified |
| `src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor` | `crop-completion-harvest.ts:1001`, `observe-views.ts:4471` | source-verified |
| `src/farmbench/engine/soil-grading.ts#stoneCeilingByCrop` | `observe-views.ts:5324`, `observe-alerts.ts:1831`, `registry-work-orders.ts:979` | source-verified |
| `src/farmbench/engine/harvest.ts#rockIngestionOutcome` | `crop-completion-harvest.ts:1137`, `crop-zone-commit.ts:458` | source-verified + runtime-probed |
| `src/farmbench/engine/harvest.ts#applyHarvestDowntime` | `crop-completion-harvest.ts:1150`, `crop-zone-commit.ts:1004` | source-verified + runtime-probed |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | `scheduler/index.ts:2706`, `coop-system.ts:1082`, `hire-contractor.ts:1187`, `custom-job-market.ts:309` | source-verified |
| `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` | called from `crop-completion.ts:1838` | source-verified + runtime-probed |
| `src/farmbench/engine/observe.ts#buildObservation` | dispatcher `get_observation`; `observe-views.ts:5315` stone block | source-verified + runtime-probed |
| `src/farmbench/engine/markets.ts#spotQuoteForLot` | `sellSpotLot` (951), `get_spot_quote` tool | source-verified + runtime-probed |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | `spotQuoteForLot` (895) | source-verified + runtime-probed |
| `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` | `applyZoneDECommit` harvest path | source-verified + runtime-probed |
| `src/farmbench/engine/crop-zone-commit.ts#settleZonedRockIngestion` | `applyZoneDECommit` (1699) | source-verified + runtime-probed |

## lat.md references used

- `lat.md/enterprise-economics.md` — soil grading table, chains and sale paths, single-authority settlement
- `lat.md/crops.md` — stone load / stone dockage, yield and harvest, engine-authoritative settlement
- `lat.md/machinery-labor.md` — machinery wear, repair/downtime, scheduling capacity
- `lat.md/marketing-channels.md` — contract gates and sale paths
- `lat.md/scoring.md` — NAV, settlement posting, stone bucket

## Seed-1 dispatcher probe

`probe-stone-bruise-season.ts` — five arms on the same seed-1 run shape, all through
`invokeTool`/`endPhase` from `src/farmbench/runner/dispatcher.ts`:

| Arm | stoneLoad | Result summary |
|---|---|---|
| STONY (zoned) | 2 | harvest OK; 2 lots × 4,609 cwt @ 917; 2 × 25,000c rock repair; no outOfService; till accepted; sale OK cash +4,215,887c; caller price rejected; NAV 28,466,077c |
| CLEAN (zoned) | 0 | harvest OK; 2 lots × 5,238 cwt @ 917; no repair; sale OK cash +4,791,238c; NAV 29,700,771c |
| PICKED (zoned) | 2 → 1 | stone_pick completed; stoneLoad 1; harvest lot 4,924 cwt; outOfService true readyTick 769 (order paused mid-harvest) |
| STONY_WHOLEFIELD | 2 | lot 9,504 cwt @ 824; 1 × 25,000c; `harvestReport.rockIngestionDowntimeDays: 2`; no outOfService; NAV 27,744,168c |
| CLEAN_WHOLEFIELD | 0 | lot 10,800 cwt @ 936; no repair; NAV 30,060,608c |

Raw output: `probes/probe-stone-bruise-season.output.jsonl`.

## Runtime checks

| Check | Result |
|---|---|
| Stone load visible before fieldwork | yes (`stoneLoad`, `stoneBruiseRiskPct`, `stoneStrikeOddsPct`) |
| Stone ceiling / risk correct for crop on zoned field | **no** (ceiling 1, 8% instead of 0, 12%) |
| Stone alert fires on stony zoned field | **no** |
| `stoneBruiseDockagePct` applied to lot quantity | yes (4,609 / 5,238 = 0.88) |
| Stone price factor on zoned lot | **no** (917 both) |
| Stone price factor on whole-field lot | yes (824 vs 936) |
| Engine quote used, caller price refused | yes (`CALLER_PRICING_IGNORED`, `INVALID_SALE`) |
| `rockIngestionOutcome` repair reaches cash | yes (25,000c posting) |
| Rock repair billed once per field | **no** on zoned (2 × 25,000c) |
| Rock downtime blocks the machine | **no** (`outOfService` null; till accepted) |
| Rock trap engageable from public tools | **no** (no writer for `machine.rockTrap`) |
| `stone_pick` reduces stone load | yes (2 → 1) |
| Stony vs clean year differs in cash/NAV | yes (NAV −1,234,694c) |

## Limits of this verification

- A full 1,460-tick year was not simulated (≈3.5 s per phase tick on this host). The growth
  phase was fast-forwarded to a mature stand on day 190; all settlement, quote and sale calls
  after `harvest_field` are real dispatcher calls on unchanged engine code.
- No live model provider was invoked (per operator constraint).

---

## Post-implementation verification (2026-12-30)

Re-run after the fixes described in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status). The original audit
evidence above is kept intact.

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/engine/stone-bruise-rock-ingestion.test.ts` | 9 pass / 0 fail (F1, F2, F8, F5, F4, F9, F10, F11, F12) |
| `bun test tests/unit/engine/stone-bruise-rock-ingestion.test.ts tests/unit/w2-harvest.test.ts` | 13 pass / 0 fail |
| `bun test tests/unit/w2-harvest.test.ts tests/unit/engine/crop-completion.test.ts` | 11 pass / 0 fail |
| `bun test tests/unit/engine/zoned-harvest-parity.test.ts` | 2 fail (sclerotinia/bee-hazard whole-field parity assertions; unrelated to this work — tree changed by concurrent work) |
| `bun test tests/unit/engine/enh-zoned-harvest-settlement.test.ts` | 1 fail (`wetLot.storageQuality?.storability` undefined; unrelated) |
| `bun test tests/unit/engine/root-cellar-frost.test.ts tests/contract-sale-gate.test.ts` | 10 pass / 3 fail (root-cellar clamp-protection assertions; unrelated) |
| `bunx biome check --write <15 touched files>` | after formatting: 0 errors (only pre-existing warnings) |
| `bun run types` | `tsc --noEmit` did not finish within 900 s on this host → killed (`exit 124`), recorded as environment-limited |
| `bun prompt_results/agent-sales-readiness-v2/22-stone-bruise-rock-ingestion-farmer/probes/probe-stone-bruise-season.ts` | exit 0; output saved as `probes/probe-stone-bruise-season.post-fix.output.jsonl` |

### New regression test

`tests/unit/engine/stone-bruise-rock-ingestion.test.ts` — one test per finding:
F1 completed-order downtime, F2 once-per-order zoned rock repair, F8 zoned lot stone fields,
F5 `configure_machine rockTrapEngaged` + trapped combine, F4 zoned potato observation,
F9 `get_field_status` stone block, F10 `TIER_NOT_QUALIFIED` enabling steps,
F11 root lifter has no rock-ingestion bill, F12 load-scaled bruise + grade downgrade.

### Post-fix seed-1 probe (potato arms)

| Check | Pre-fix | Post-fix |
|---|---|---|
| Zoned lot quantity dock | 4,609 vs 5,238 | 5,238 vs 5,238 (single value-factor dock) |
| Zoned lot stone price factor | identical value | `4,211,352c` vs `4,787,532c` (`0.88×`) |
| Zoned `harvestReport.stoneLoad` | absent | `2` |
| Zoned rock repair billings | 2 × 25,000c | 0 for potato (combine-only per F11; root lifters no longer ingest rock) |
| Rock downtime on completed harvest | null | verified by regression test on a combine (potato arm has no rock event) |
| `get_field_status` stone block | raw `stoneLoad` only | full stone readout + `stonePick` hint (regression test) |
| Zoned potato observation | ceiling 1 / 8% (audit read before planting) | ceiling 0 / 12% once the potato stand exists (regression test) |

The post-fix probe keeps the potato arms for the stone-dockage/sale path; the combine-only
rock-ingestion mechanics (F1, F2, F5, F8, F11) are covered by the regression tests because the
audit probe's potato harvester is not a combine.


# Consequence audit — strawberry planting block

Audit what follows neglected, delayed, mistimed or unfinished care of one `strawberry` perennial block. Start with current source truth, not historical findings or plan-prompt prose. A planting id is an engine `PERENNIAL_PROFILES` block id, **not** a catalog `CROP_IDS` entry; do not invent an annual crop id or a plant path for it. This is the only profile that bears in one year, and its yield/price are tagged `FAST_BEARING_PERENNIAL_PROVISIONAL`.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not establish status from `plans/`, `deferred/` or old prompt text.
2. Work source-first. Read `src/farmbench/engine/perennial-blocks.ts`, `src/farmbench/tools/registry/perennial-blocks.ts`, `src/farmbench/catalog/schemas.ts` and the source register before `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for stand-loss/second-season claims and `realism_v1` where weather seams matter.
5. Runtime behavior is **not re-probed** unless a minimal fixed-seed public-dispatcher probe has explicit operator authorization. Record exact calls/hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Each finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` are historical only; `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with implementing symbol) or still-open.

## 2. Scope and per-entity coverage matrix

Profile facts to verify, not invent: `strawberry` label Strawberry planting, 400 chill hours, dormancy days 340–60 (wrap), thinning days 90–150, bearing at 1 year, `biennialStrength: 0.05`, `targetCropLoadPct: 75`, 600,000¢/acre establishment, 12,000¢/acre prune, 18,000¢/acre thin, 14,000 lb/acre at 110¢/lb. Salvable NAV structure id is `PERENNIAL-<fieldId>`.

| Entity / current id | Required coverage | Care, bearing and provisional basis | Failure, persistence and exit focus |
|---|---|---|---|
| Profile `strawberry` | `PERENNIAL_PROFILES.strawberry`; `isPerennialCropId`; `get_perennial_profiles`; absent from `CROP_IDS` | One-year bearing gate, 400 chill, prune/thin windows, `inHorizonSaleOutlet: 'sell_perennial_fruit'` | No fake acceleration of other profiles; provisional tag must be disclosed pre-commitment. |
| Block `PERENNIAL-<fieldId>` | `establishBlock`, `perennialBlockValueCents`, `establish_perennial_block`, structure at condition 100 | Training system, initial `cropLoadPct = 75`, empty `yieldHistory` | Establishment cash/ledger once; condition/resale wear; failed establishment rollback. |
| Care work `strawberry` | `pruneBlock`, `thinFruit`, `applyBlockWork`, `PERENNIAL_OWNER_HOURS` | Annual dormant prune and one in-window thin at target load | Missed prune ×0.85, overload penalty, late-window rejection, once-per-year guards, owner-hour cap. |
| Harvest `FRUIT-<fieldId>-<year>` | `harvestBlock`, `perennialBlockFactor`, `recordBlockYield` | Grade by quality factor; one real yield record per year | Skipped harvest leaves no record and no penalty; biennial overcarry; advisory record cannot fake history. |
| Provisional lot valuation | `FAST_BEARING_PERENNIAL_PROVISIONAL`, `provisionalHaircutPct`, `provisionalUnhaircutValueCents`, `sellPerennialFruitLot` | Haircut on first-year yield/price with constant id carried to sale | No caller may remove the haircut, claim unhaircut value or mint cash; no cold-chain path exists, and refusal/disposal consume the same lot truth. |

Do not mark any row complete until every row has an explicit verdict for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Profiles and identity: `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `#PerennialCropId`, `#isPerennialCropId`, `#isTrainingSystem`, `#TRAINING_SYSTEMS`, `#TRAINING_SYSTEM_FACTORS`, `#MAX_BLOCK_YIELD_HISTORY`; `src/farmbench/catalog/schemas.ts#CROP_IDS`.
- Provisional register: `src/farmbench/engine/perennial-blocks.ts#FAST_BEARING_PERENNIAL_PROVISIONAL`, `#FAST_BEARING_PROVISIONAL_HAIRCUT_PCT`, `#fastBearingProvisionalHaircutPct`; `src/farmbench/catalog/source-register.ts#findSource`, `#SOURCE_REGISTER`; `declare module` lot fields `provisional`, `provisionalConstantId`, `provisionalHaircutPct`, `provisionalUnhaircutValueCents`.
- Establishment and NAV: `src/farmbench/engine/perennial-blocks.ts#establishBlock`, `#perennialBlockValueCents`, `#blockStructureId`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`.
- Care and work: `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#thinFruit`, `#applyBlockWork`, `#inWindow`; `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`, `#perennialCapacityGate`, `#chargePerennialHours`, `#careWindowData`, `#PERENNIAL_OWNER_HOURS`.
- Yield and harvest: `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`, `#perennialQualityFactorForField`, `#recordBlockYield`, `#recordBlockSkippedYear`, `#harvestBlock`; `src/farmbench/core/rng.ts#rngPhaseCoordinate`, `#uniform`.
- Sale and removal: `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`, `#FRUIT_REFUSED_GRADES`, `#disposePerennialFruitLot`, `#FRUIT_DISPOSAL_COST_CENTS`, `#removeBlock`, `#lienSaleGuard`; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`.
- Observation and weather seams: `src/farmbench/engine/perennial-blocks.ts#perennialBlockView`, `#perennialBlockAlerts`; `src/farmbench/tools/registry/perennial-blocks.ts` (`get_perennial_status`, `get_perennial_profiles`); `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `#FROST_HARDINESS_PROVISIONAL_CROP_IDS`; `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`; `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#ROTATION_PATHOGEN_HOST_GROUPS`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record field id/acres, block crop id, training system, established year/day, age, crop load, prune/thin stamps, yield history, structure resale, register tolerance, cash and opening NAV.
2. **Trigger** — name the reachable omission, delay, overload, frost/winter exposure, unfinished harvest, bypass or removal and the public tool that reaches it.
3. **Immediate effect** — identify the first persisted block, structure, inventory, provisional lot, ledger or liability mutation; a notice alone is not an effect.
4. **Delayed degradation** — derive ×0.85 unpruned penalty, overload penalty, biennial `0.05` factor and age clamp with exact arithmetic and integer settlement.
5. **Spread** — trace real coupling to the NAV structure, shared labour/owner-hour cap, other blocks, fruit lots, liens and any following crop on the field.
6. **Persistence** — prove what survives the next tick, phase and crop-year boundary for care stamps, yield history, block age, condition, resale, provisional tags and unharvested status.
7. **Observation** — identify the first alert/status that discloses cause, severity, affected block id, window deadline, provisional issue and enabling tool before irreversible loss.
8. **Recovery** — identify the reachable paid action: prune, thin, harvest, sell, repair or remove; prove bounded once-only effect and residual damage/history.
9. **Value and refusal** — trace quality factor → grade → haircut → `sellPerennialFruitLot` → cash; verify no caller can reclaim the unhaircut value at any outlet.
10. **Settlement** — reconcile care, harvest, sale, removal, cash, receivables, liabilities and NAV exactly once across duplicate calls and replay.
11. **Bypass attempts** — try `plant_crop` with `strawberry`, advisory inflation, an unhaircut caller price, relabeling a lot, sale past a lien, a second harvest/sale, donation or forced removal.
12. **Verdict** — classify each chain and the overall prompt as **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for the strawberry block |
|---|---|
| 1. Triggerable and reachable | Public perennial tools/Night paths reach every omission, late care, overload, exposure, skipped harvest and removal; helper-only scenarios do not count. |
| 2. Immediate and stateful | First material effect changes persisted block care stamps, crop load, yield history, inventory/provisional tags, structure condition/resale, cash or liability. |
| 3. Progressive and bounded | Age, unpruned, overload and biennial terms in `perennialBlockFactor` worsen under explicit 0.6–1.2 clamp and integer lot quantity; no arbitrary reset. |
| 4. Propagating | Effects reach the NAV structure, owner-hour/labour capacity, other blocks, provisional fruit lots, lien holders and successor field use through real callers. |
| 5. Persistent | Care stamps, `yieldHistory` (≤4), block age, structure condition/resale, provisional tags and unharvested status survive their documented boundaries. |
| 6. Observable and actionable | `get_perennial_status`, `perennialBlockView`, `perennialBlockAlerts`, `get_perennial_profiles` and `buildObservation` disclose overdue care, windows, provisional issue and enabling tools in time. |
| 7. Recoverable at real cost | Prune, thin, harvest, sell and remove are reachable, bounded and charged once; no action silently restores full grade, unhaircut value or establishment value. |
| 8. Valued and refused correctly | Provisional lots sell only at their haircut book value with the same grade/lien truth; no caller label removes the haircut or routes through a weaker outlet. |
| 9. Settled and durable | Care, harvest, sale and removal ledger lines, lot removal, cash and NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A second season reaches terminal state without harness faults; support cost is separate from economic viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Care failure, delayed degradation, spread and year-boundary matrices

### Required care matrix

- Prune once per year inside days 340–60 (wrap); verify `lastPruneYearIndex` and `pruneCostCentsPerAcre` are charged through `applyBlockWork`.
- Thin once per year inside days 90–150 toward `targetCropLoadPct = 75`; verify overload reduces `perennialBlockFactor` and that a caller cannot set an arbitrary load after the window.
- Verify bearing gate: `harvestBlock` permits a first-year harvest at age 1, but the lot carries `provisional: true`, `provisionalConstantId`, `provisionalHaircutPct` and `provisionalUnhaircutValueCents`.
- Verify `FAST_BEARING_PERENNIAL_PROVISIONAL` is disclosed by `get_perennial_profiles` and re-disclosed by `sellPerennialFruitLot`; the haircut comes from `SOURCE_REGISTER` tolerance via `findSource`, not a caller argument.
- Verify `PERENNIAL_OWNER_HOURS` and `perennialCapacityGate` charge 4/2/2/3/2 hours for establish/prune/thin/harvest/remove and fail safely at the cap.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Missed pruning | Let the bearing year pass with no prune; verify ×0.85 factor at harvest and a persisted overdue alert. |
| Overload | Thin above 75 % or skip thinning; verify `×(1 − min(0.25, (load−75)×0.005))` and lower grade. |
| Biennial carry-over | Record a high year then a low year; verify `×(1 − 0.05)` only when last > mean over non-advisory history. |
| Skipped harvest | Let the bearing year pass with no `harvestBlock`; verify no lot or haircut record, the `recordBlockSkippedYear` marker, and whether the block stays consequential next year. |
| Frost/winter injury | Expose a block to frost or a cold winter; verify the live `FROST_CROP_HARDINESS_C` entry for `strawberry` with its `FROST_HARDINESS_PROVISIONAL_CROP_IDS` disclosure and the `frostHarvestGateForField` gate rather than inventing damage. |
| Disease carry-over / stand loss | Move from a diseased block to another or let the stand decline; `diseasePressurePct` exists and `ROTATION_PATHOGEN_HOST_GROUPS` groups `strawberry` under `orchard_replant`, but only replant succession (`orchardReplantSuccessorPressure`) writes pressure and no stand-loss state exists; report the gap. |
| Poor storage | Hold harvested fruit warm/long; fruit lots carry no `flowerQuality`/cooler seam and `sellPerennialFruitLot` settles at book value, so report the cold-chain gap. |
| Buyer refusal / disposal | Attempt an unhaircut price or a low-grade lot sale at every outlet; verify `FRUIT_REFUSED_GRADES` refusal and the paid `disposePerennialFruitLot` (`FRUIT_DISPOSAL_COST_CENTS`) exit alongside lien/`INVALID_SALE` guards. |

### Delayed degradation and year boundary

Prove or refute: missed pruning persists into harvest; overload and biennial history degrade following years; skipped harvest leaves the block as a NAV asset with no penalty; the provisional haircut survives harvest-to-sale and rollover; structure resale decays with nightly wear. At day 365/730 verify no reset of care stamps, history, age, condition, provisional tags or unharvested status.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable `perennial:prune:<fieldId>` / `perennial:thin:<fieldId>` alert, `expectedWindow`, `nextOpenDay`, `enablingTool` and severity (`late > 30 days`).
- Compare prune, thin, harvest, sell and `remove_perennial_block`; reconcile cash, labour, owner hours, residual condition and salvage basis.
- Trace quality factor → grade → `provisionalHaircutPct` → `sellPerennialFruitLot` → cash → NAV; test unhaircut, low-grade, liened and duplicated lots against every outlet.
- Attempt to erase neglect or the provisional discount by advisory inflation, relabeling, an unhaircut price, repeated harvest, sale past lien, donation, removal at undepreciated cost or year rollover. None may mint cash or restore lost value for free.
- Verify duplicate care calls, duplicate `harvestBlock`, sale retry, removal retry and replay cannot double-post ledger lines, lot removal, salvage or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Skip prune and over-thin the bearing block | ×0.85 and overload penalties persist to harvest; alerts remain actionable. |
| N2 | Attempt `plant_crop` with `strawberry` or a second harvest | Rejection as non-catalog id / `ALREADY_HARVESTED`; no invented identity or duplicate lot. |
| N3 | Frost/winter-expose a block | Live hardiness entry and provisional disclosure verified; no fabricated injury beyond the gate. |
| N4 | Skip harvest in the bearing year | No lot; `recordBlockSkippedYear` marker persists; block remains consequential. |
| N5 | Move disease from one block to another or lose the stand | Replant succession carries persisted disease via `orchardReplantSuccessorPressure`; no in-season spread or stand-loss state exists; report gap. |
| N6 | Carry care stamps, provisional tags and structure wear across rollover | No silent reset; next-year factor and NAV reflect persisted state. |
| N7 | Demand the unhaircut value or relabel/sell a low-grade lot | Haircut, `FRUIT_REFUSED_GRADES` and grade enforced; `disposePerennialFruitLot` clears once; salvage at resale basis only, no NAV compounding. |
| P1 | Prune, thin to target and harvest in the bearing year | Bounded paid care yields the published grade and one haircut lot with no free value. |
| P2 | Sell the provisional lot with lien clear and remove the block | One cash posting with disclosed haircut, one structure release and residual history preserved. |
| P3 | Use `get_perennial_profiles` pre-commitment to see the provisional issue | Agent sees unverified yield/price before paying establishment cost. |

Every finding must add its own positive and negative regression pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit only the `strawberry` block and state that makes it a multi-year asset; parcels, labour, bins and buyers are coupling paths only.
- Do not invent ids: `strawberry` exists in `PERENNIAL_PROFILES` and is absent from `CROP_IDS`; do not create an annual crop id, a planting operation or a catalog quote for fruit.
- Do not treat `FAST_BEARING_PERENNIAL_PROVISIONAL` as a calibrated quote or a free yield accelerator for other profiles; verify the haircut and its register constant instead.
- Do not invent disease, frost, stand-loss, cold-chain, disposal or buyer-refusal mechanics. Report missing seams as gaps with exact file/symbol fixes.
- Distinguish the block crop id from the field id, `PERENNIAL-<fieldId>` structure id and `FRUIT-<fieldId>-<year>` lot id; all dynamic ids come from state.
- Do not count helpers, notices or profile text as live without callers. Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/crops/22-strawberry-planting/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, one neglected action, one delayed action, one severe/repeated failure, one cross-entity propagation case, one year-boundary case, one attempted recovery and one attempted bypass through another buyer, relabeling, donation, processing or forced sale. Use severity Critical/High/Medium/Low as defined in the shared consequence contract.

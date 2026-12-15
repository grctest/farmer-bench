# Consequence audit — grape vineyard block

Audit what follows neglected, delayed, mistimed or unfinished care of one `grape` perennial block, labelled **Vineyard**. Start with current source truth, not historical findings or plan-prompt prose. A vineyard id is an engine `PERENNIAL_PROFILES` block id, **not** a catalog `CROP_IDS` entry; do not invent an annual crop id or a plant path for it.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not establish status from `plans/`, `deferred/` or old prompt text.
2. Work source-first. Read `src/farmbench/engine/perennial-blocks.ts`, `src/farmbench/tools/registry/perennial-blocks.ts` and `src/farmbench/catalog/schemas.ts` before `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for multi-year/bearing/removal claims and `realism_v1` where weather seams matter.
5. Runtime behavior is **not re-probed** unless a minimal fixed-seed public-dispatcher probe has explicit operator authorization. Record exact calls/hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Each finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` are historical only; `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with implementing symbol) or still-open.

## 2. Scope and per-entity coverage matrix

Profile facts to verify, not invent: `grape` label Vineyard, 700 chill hours, dormancy days 345–60 (wrap), thinning days 110–170, bearing at 3 years, `biennialStrength: 0.07`, `targetCropLoadPct: 70`, 2,200,000¢/acre establishment, 28,000¢/acre prune, 26,000¢/acre thin, 8,000 lb/acre at 80¢/lb. Salvable NAV structure id is `PERENNIAL-<fieldId>`.

| Entity / current id | Required coverage | Care and bearing | Failure, persistence and exit focus |
|---|---|---|---|
| Profile `grape` | `PERENNIAL_PROFILES.grape`; `isPerennialCropId`; `get_perennial_profiles`; absent from `CROP_IDS` | Three-year bearing gate, 700 chill, prune/thin windows | Juvenile vineyard cannot monetise in 365 days; no caller may supply a bearing or yield override. |
| Block `PERENNIAL-<fieldId>` | `establishBlock`, `perennialBlockValueCents`, `establish_perennial_block`, structure at condition 100 | Training system (e.g. `pergola`, `spur_pruned`), initial `cropLoadPct = 70`, empty `yieldHistory` | Establishment cash/ledger once; condition/resale wear; failed establishment rollback. |
| Care work `grape` | `pruneBlock`, `thinFruit`, `applyBlockWork`, `PERENNIAL_OWNER_HOURS` | Annual dormant prune and one in-window thin at target load | Missed prune ×0.85, overload penalty, late-window rejection, once-per-year guards, owner-hour cap. |
| Harvest `grape` | `harvestBlock`, `perennialBlockFactor`, `recordBlockYield` | Grade by quality factor, one real yield record per year | Not harvesting leaves no record and no penalty; weak biennial overcarry; advisory record cannot fake history. |
| Fruit lot `FRUIT-<fieldId>-<year>` | `sellPerennialFruitLot`, `lienSaleGuard`, `removeBlock` | Book value from quality-adjusted grade; NAV structure salvage | Buyer refusal gap, no cold chain, paid disposal, duplicate lot/sale, removal at resale basis only. |

Do not mark any row complete until every row has an explicit verdict for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Profiles and identity: `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `#PerennialCropId`, `#isPerennialCropId`, `#isTrainingSystem`, `#TRAINING_SYSTEMS`, `#TRAINING_SYSTEM_FACTORS`, `#MAX_BLOCK_YIELD_HISTORY`; `src/farmbench/catalog/schemas.ts#CROP_IDS`.
- Establishment and NAV: `src/farmbench/engine/perennial-blocks.ts#establishBlock`, `#perennialBlockValueCents`, `#blockStructureId`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`.
- Care and work: `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#thinFruit`, `#applyBlockWork`, `#inWindow`; `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`, `#perennialCapacityGate`, `#chargePerennialHours`, `#careWindowData`, `#PERENNIAL_OWNER_HOURS`.
- Yield and biennial: `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`, `#perennialQualityFactorForField`, `#recordBlockYield`, `#recordBlockSkippedYear`, `#harvestBlock`; `src/farmbench/core/rng.ts#rngPhaseCoordinate`, `#uniform`.
- Sale and removal: `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`, `#FRUIT_REFUSED_GRADES`, `#disposePerennialFruitLot`, `#FRUIT_DISPOSAL_COST_CENTS`, `#removeBlock`, `#lienSaleGuard`; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`.
- Observation and weather seams: `src/farmbench/engine/perennial-blocks.ts#perennialBlockView`, `#perennialBlockAlerts`; `src/farmbench/tools/registry/perennial-blocks.ts` (`get_perennial_status`, `get_perennial_profiles`); `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `#FROST_HARDINESS_PROVISIONAL_CROP_IDS`; `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`; `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#ROTATION_PATHOGEN_HOST_GROUPS`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record field id/acres, block crop id (`grape`), training system, established year/day, age, crop load, prune/thin stamps, yield history, structure resale, cash and opening NAV.
2. **Trigger** — name the reachable omission, delay, overload, frost/winter exposure, unfinished harvest, bypass or removal and the public tool that reaches it.
3. **Immediate effect** — identify the first persisted block, structure, inventory, ledger or liability mutation; a notice alone is not an effect.
4. **Delayed degradation** — derive ×0.85 unpruned penalty, overload penalty, biennial `0.07` factor, training yield factor and age clamp with exact arithmetic and integer settlement.
5. **Spread** — trace real coupling to the NAV structure, shared labour/owner-hour cap, other blocks, fruit lots, liens and any following crop on the field.
6. **Persistence** — prove what survives the next tick, phase and crop-year boundary for care stamps, yield history, block age, condition, resale and unharvested status.
7. **Observation** — identify the first alert/status that discloses cause, severity, affected vineyard block id, window deadline and enabling tool before irreversible loss.
8. **Recovery** — identify the reachable paid action: prune, thin, harvest, sell, repair or remove; prove bounded once-only effect and residual damage/history.
9. **Value and refusal** — trace grade → lot value → `sellPerennialFruitLot` → cash, lien guard and distressed/alternative outlets; check whether any buyer can refuse or discount the same truth.
10. **Settlement** — reconcile care, harvest, sale, removal, cash, receivables, liabilities and NAV exactly once across duplicate calls and replay.
11. **Bypass attempts** — try `plant_crop` with `grape`, `record_block_yield` advisory inflation, relabeling a lot, selling past a lien, a second harvest/sale, donation or forced removal.
12. **Verdict** — classify each chain and the overall prompt as **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for the vineyard block |
|---|---|
| 1. Triggerable and reachable | Public perennial tools/Night paths reach every omission, late care, overload, exposure, skipped harvest and removal; helper-only scenarios do not count. |
| 2. Immediate and stateful | First material effect changes persisted block care stamps, crop load, yield history, inventory, structure condition/resale, cash or liability. |
| 3. Progressive and bounded | Age, unpruned, overload and biennial terms in `perennialBlockFactor` worsen under explicit 0.6–1.2 clamp and integer lot quantity; no arbitrary reset. |
| 4. Propagating | Effects reach the NAV structure, owner-hour/labour capacity, other blocks, fruit lots, lien holders and successor field use through real callers. |
| 5. Persistent | Care stamps, `yieldHistory` (≤4), block age, structure condition/resale and unharvested status survive their documented ticks/phases/years. |
| 6. Observable and actionable | `get_perennial_status`, `perennialBlockView`, `perennialBlockAlerts` and `buildObservation` disclose overdue prune/thin, windows, ids and enabling tools in time. |
| 7. Recoverable at real cost | Prune, thin, harvest, sell and remove are reachable, bounded and charged once; no action silently restores full grade, yield or establishment value. |
| 8. Valued and refused correctly | Fruit lots and block salvage consume the same quality/grade/lien truth; no caller label upgrades a lot and no weak outlet launders it. |
| 9. Settled and durable | Care, harvest, sale and removal ledger lines, lot removal, cash and NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A multi-year run reaches terminal state without harness faults; support cost is separate from economic viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Care failure, delayed degradation, spread and year-boundary matrices

### Required care matrix

- Prune once per year inside days 345–60 (wrap); verify `lastPruneYearIndex` and `pruneCostCentsPerAcre` are charged through `applyBlockWork`.
- Thin once per year inside days 110–170 toward `targetCropLoadPct = 70`; verify overload reduces `perennialBlockFactor` and that a caller cannot set an arbitrary load after the window.
- Verify bearing gate: `harvestBlock` rejects with `NOT_BEARING` until age 3, so no grape sale exists inside a 365-day run; report any claim of in-horizon monetisation as a defect.
- Verify `recordBlockYield` advisory flag: advisory observations never enter the biennial mean and never consume the year's real harvest record.
- Verify `TRAINING_SYSTEM_FACTORS` yield/cost effects (e.g. `pergola` 1.15/1.18, `spur_pruned` 0.96/0.92) are consumed at harvest and establishment, not merely disclosed.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Missed pruning | Let a bearing year pass with no prune; verify ×0.85 factor at harvest and a persisted overdue alert. |
| Overload | Thin above 70 % or skip thinning; verify `×(1 − min(0.25, (load−70)×0.005))` and lower grade. |
| Biennial carry-over | Record a high year then a low year; verify `×(1 − 0.07)` only when last > mean over non-advisory history. |
| Skipped harvest | Let a bearing year pass with no `harvestBlock`; verify no lot, the `recordBlockSkippedYear` marker and yield-history gap, and whether the block stays consequential next year. |
| Frost/winter injury | Expose a block to frost or a cold winter; verify the live `FROST_CROP_HARDINESS_C` entry for `grape` with its `FROST_HARDINESS_PROVISIONAL_CROP_IDS` disclosure and the `frostHarvestGateForField` gate rather than inventing damage. |
| Disease carry-over | Move from a diseased block to another block; `diseasePressurePct` exists and `ROTATION_PATHOGEN_HOST_GROUPS` groups `grape` under `orchard_replant`, but only replant succession (`orchardReplantSuccessorPressure`) writes pressure; report the remaining spread gap. |
| Poor storage | Hold a harvested fruit lot warm/long; fruit lots carry no `flowerQuality`/cooler seam and `sellPerennialFruitLot` settles at book value, so report the cold-chain gap. |
| Buyer refusal / disposal | Present a low-grade lot at every outlet; verify `FRUIT_REFUSED_GRADES` refusal and the paid `disposePerennialFruitLot` (`FRUIT_DISPOSAL_COST_CENTS`) exit alongside lien/`INVALID_SALE` guards. |

### Delayed degradation and year boundary

Prove or refute: missed pruning persists into the next harvest; overload and biennial history degrade following years; skipped harvest leaves the block as a NAV asset with no penalty; structure resale decays with nightly wear; stale prune/thin stamps roll into next year's alerts. At day 365/730 verify no reset of care stamps, history, age, condition or unharvested status.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable `perennial:prune:<fieldId>` / `perennial:thin:<fieldId>` alert, `expectedWindow`, `nextOpenDay`, `enablingTool` and severity (`late > 30 days`).
- Compare prune, thin, harvest, sell and `remove_perennial_block`; reconcile cash, labour, owner hours, residual condition and salvage basis.
- Trace `perennialBlockFactor` → lot grade/value → `sellPerennialFruitLot` → cash → NAV; test low-grade, liened and duplicated lots against every outlet.
- Attempt to erase neglect by advisory yield inflation, relabeling, repeated harvest, sale past lien, donation, removal at undepreciated cost or year rollover. None may mint cash, clear liens or restore lost grade for free.
- Verify duplicate care calls, duplicate `harvestBlock`, sale retry, removal retry and replay cannot double-post ledger lines, lot removal, salvage or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Skip prune and over-thin a bearing vineyard block | ×0.85 and overload penalties persist to harvest; alerts remain actionable. |
| N2 | Attempt `plant_crop` with `grape` or harvest while juvenile | Rejection as non-catalog id / `NOT_BEARING`; no invented crop identity or lot. |
| N3 | Frost/winter-expose a block | Live hardiness entry and provisional disclosure verified; no fabricated injury beyond the gate. |
| N4 | Skip harvest for a bearing year | No lot; `recordBlockSkippedYear` marker persists; block remains consequential. |
| N5 | Move disease from one block to another | Replant succession carries persisted disease via `orchardReplantSuccessorPressure`; no in-season spread path exists; report the remaining gap. |
| N6 | Carry care stamps, history and structure wear across rollover | No silent reset; next-year factor and NAV reflect persisted state. |
| N7 | Relabel/sell a low-grade or liened lot, then remove the block | `FRUIT_REFUSED_GRADES` and lien gates apply; `disposePerennialFruitLot` clears once; salvage at resale basis only, no NAV compounding. |
| P1 | Prune, thin to target and harvest in a bearing year | Bounded paid care yields the published grade and one lot with no free value. |
| P2 | Sell the lot with lien clear and remove the block | One cash posting, one structure release and residual history preserved. |
| P3 | Use `get_perennial_status` pre-commitment to avoid a juvenile block | Horizon warning prevents a fake in-year sale and preserves capital. |

Every finding must add its own positive and negative regression pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit only the `grape` block and state that makes it a multi-year asset; parcels, labour, bins and buyers are coupling paths only.
- Do not invent ids: `grape` exists in `PERENNIAL_PROFILES` and is absent from `CROP_IDS`; do not create an annual crop id, a planting operation or a catalog quote for fruit.
- Do not confuse the vineyard with any wine/crush enterprise; the only outlet is the block-level fruit lot at its recorded book value.
- Do not invent disease, frost, cold-chain, disposal or buyer-refusal mechanics. Report missing seams as gaps with exact file/symbol fixes.
- Distinguish the block crop id from the field id, `PERENNIAL-<fieldId>` structure id and `FRUIT-<fieldId>-<year>` lot id; all dynamic ids come from state.
- Do not count helpers, notices or profile text as live without callers. Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/crops/19-grape-vineyard/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, one neglected action, one delayed action, one severe/repeated failure, one cross-entity propagation case, one year-boundary case, one attempted recovery and one attempted bypass through another buyer, relabeling, donation, processing or forced sale. Use severity Critical/High/Medium/Low as defined in the shared consequence contract.

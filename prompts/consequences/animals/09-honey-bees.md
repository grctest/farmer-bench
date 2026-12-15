# Consequence audit — honey bees

Audit the consequences of neglected, starved, untreated, misplaced or overexposed honey bee colonies (`bees`, apiary colonies established through `manage_bees`). Start with current source and catalog truth, not historical findings or plan-prompt prose. Follow each omission from sugar-syrup starvation and mite-treatment failure through dearth, queen failure, weak colonies, pollination failure, pesticide drift and tainted honey to winter loss, grade C honey, buyer refusal and carry-over.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `livestock.md` and its Apiary/Shared apiary gates/Winter ration subsections, `livestock-systems.md`, `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text as current truth.
2. Work source-first. Read the current animal/apiary catalogs, schemas and bee engine before `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat seeds `2` and `3`; use 730 days for winter survival/carry-over and `realism_v1` where bloom/weather seams matter.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, the full check chain or live providers.
6. For each finding record: exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, proposed fix, and paired positive/negative regression scenarios.
7. Prior `prompt_results/` audits are historical. Produce a `Resolved since prior audit` subsection in `findings-and-fixes.md` naming each previously-reported finding as resolved (with implementing symbol) or still-open with current evidence.

## 2. Scope and per-asset coverage matrix

Catalog entity is `bees` (housing `apiary`, feed `sugar-syrup`, products `honey_extracted` and `pollination`, cap 30 colonies). Colonies use persisted `B-<n>` ids allocated by `allocateColonyId`; do not invent ids or colony counts.

| Asset / current id | Required coverage | Upkeep, treatment and siting | Failure, spread and recovery focus |
|---|---|---|---|
| Colony `B-<n>` (`bees`, cap 30) | `manage_bees action=establish`, `updateColony`, `get_herd_status`/apiary status | Sugar syrup, mite treatment/withdrawal, requeen, splits, health | Starvation, Varroa damage above the threshold, queen failure, weak colonies, mortality |
| Honey lot `honey_extracted` | `harvestCapacity`, `honeyGrade`, `apiaryStorageQuality`, honey sale | Extraction labor, dry storage, smoke/chemical control | Tainted/grade C or processing honey, oversupply discount, buyer refusal |
| Pollination contract | `manage_bees action=offers/accept_contract`, `pollinationFactor`, `contractBloomSpray` | Book colonies near bloom, spray evidence, `POLLINATION_BOOKING_FEE_SHARE` | Weak/undelivered colonies, bloom spray breach, booking-fee-only settlement |
| Apiary yard / siting | `assessHiveSiting`, `geographyForageFactor`, `driftExposureForPlacement` | Stock-proof yard, near-bloom plan, forage/dearth, water | Pesticide drift, drought dearth, hive-stock interaction and beekeeper fallout |
| Hive asset / value | Establish capital `hive_value_cents`, `deriveSplitReady`, `deriveWinterRisk` | Winter ration, splits, colony high-water mark | Winter loss, weak surviving colonies, carry-over, hive sale via `sellHiveColony`, dead-colony exit via `disposeColony` |

Do not mark any row complete until every applicable failure has an explicit verdict for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Catalog and identity: `src/farmbench/catalog/data/animals/animals.json` (id `bees`, feed `sugar-syrup`, products); `src/farmbench/catalog/data/apiary/apiary.json` (mite/queen/winter/pollination values); `src/farmbench/catalog/animals.ts#parseAnimalCatalog`; `src/farmbench/catalog/apiary.ts#parseApiaryCatalog`, `#loadApiaryCatalog`; `src/farmbench/catalog/schemas.ts#ANIMAL_IDS`, `#ApiaryCatalogSchema`.
- Colony engine: `src/farmbench/engine/bees.ts#createApiarySystem`, `#updateColony`, `#disposeColony` (dead-colony exit with settlement), `#sellHiveColony` (live hive-resale path), `#apiaryAlerts`, `#deriveSplitReady`, `#deriveWinterRisk`, `#hiveMoveStress`, `#effectiveHives`, `#requiredHivesPerAcre`, `#pollinationFactor`, `#pollinationSettlementRiskFactor`, `#resolveHoneyOversupply`, `#MITE_HEALTH_DEBIT_PER_TICK`, `#HONEY_OVERSUPPLY_DISCOUNT_SHARE`, `#HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK`.
- Mite threshold: `src/farmbench/engine/bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD`; Varroa season curve in `src/farmbench/engine/apiary-quality.ts#varroaSeasonFactor`.
- Shared gates: `src/farmbench/engine/apiary-gates.ts#allocateColonyId`, `#withColonyHighWater`, `#splitGate`, `#contractBloomSpray`, `#SPLIT_MIN_HEALTH_PCT`, `#FORAGE_DEARTH_GRACE_TICKS`, `#FORAGE_DEARTH_HEALTH_PER_TICK`, `#APIARY_CHORE_PHASE_CAP`.
- Winter/storage: `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`; `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage`, `#apiaryStorageQuality`, `#smokeHoneyTaintRisk`.
- Pollination contracts: `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE`; `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`; `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries`.
- Quality and refusal: `src/farmbench/engine/apiary-quality.ts#honeyGrade`, `#honeyGradeFromHiveState`, `#assessHiveSiting`, `#geographyForageFactor`, `#bloomBonusForField`, `#FORAGE_CUT_NECTAR_WINDOW_DAYS`, `#harvestCapacity`, `#buyerStanding`, `#buyerStandingPremiumPct`, `#buyerChannelGate`, `#driftExposureForPlacement`, `#beekeeperFallout`, `#HIVE_SITE_CONSTRAINTS`.
- Observation: `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection`; public `get_apiary_quality` in `src/farmbench/tools/registry/foundation.ts`.
- Settlement: `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record colony ids, population, health, mite level, syrup/winter feed, queen status, withdrawal, siting/forage, contracts, honey lots, colony high-water mark and opening NAV.
2. **Trigger** — name the public omission, delay, wrong placement, treatment skip, spray exposure or failure and the tool/action that can reach it.
3. **Immediate effect** — identify the first persisted health, population, mite, feed, queen, taint, contract, notice or liability mutation.
4. **Delayed degradation** — derive compounding mite growth, dearth/starvation, queenless loss, health/population decline and winter debt under explicit clamps and integer settlement.
5. **Spread** — trace the real coupling to nearby colonies, crops needing pollination, neighbor beekeepers, honey buyers, spray work orders and shared labor.
6. **Persistence** — prove what survives the next tick, phase and crop-year boundary, including mite load, taint, grade, winter loss, high-water ids and buyer standing.
7. **Observation** — identify the first status/alert disclosing cause, severity, affected ids, deadline and enabling recovery before irreversible loss.
8. **Recovery** — identify the reachable paid action (feed, treat, requeen, split, reposition, clean storage, harvest after withdrawal) with bounded gain and residual damage; prove retries cannot double-charge or double-heal.
9. **Value and refusal** — trace honey grade, buyer standing and hive value at sale; show tainted, grade C or processing honey and weak stocks discounted or refused.
10. **Settlement** — reconcile pollination fees, honey sales, feed/treatment costs, liabilities and NAV exactly once across duplicate completion hooks and replay.
11. **Bypass attempts** — try relabeling honey, alternate buyer, donation, processing outlet, insurance, salvage, forced sale or ownership transfer as alternate exits.
12. **Verdict** — classify each chain and the overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for honey bees |
|---|---|
| 1. Triggerable and reachable | Public `manage_bees`, work-order/spray and Night paths reach every starvation, mite, dearth, queen, drift and contract case; helpers alone do not count. |
| 2. Immediate and stateful | First material effect changes persisted colony health/population/mite/feed/queen/taint, contract, lot, notice or liability. |
| 3. Progressive and bounded | Mite growth, starvation, queenless decline and winter loss worsen under explicit clamps; no instant reset or unbounded integer. |
| 4. Propagating | Real paths reach nearby colonies, pollination crops, neighbor beekeepers, buyers, spray work orders and shared labor. |
| 5. Persistent | Mite load, taint, grade, winter survival, high-water ids, contract history and buyer standing survive documented boundaries. |
| 6. Observable and actionable | `get_apiary_quality`, `apiaryAlerts` and sale gates disclose cause, severity, affected ids, deadline and enabling tool in time. |
| 7. Recoverable at real cost | Feed, treat, requeen, split, reposition, clean storage and harvest-after-withdrawal are reachable, bounded and charged once. |
| 8. Valued and refused correctly | Honey and hive outlets consume the same grade, taint, residue, withdrawal and standing truth; no premium relabel or weaker outlet bypass. |
| 9. Settled and durable | Pollination fees, honey sales, feed/treatment, disposal, liabilities and NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A second season/colony cycle reaches terminal state without harness faults; guard paths fail safely and support cost is separate from economic viability. |

For each gate record the public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failure and delayed-consequence coverage

### Required upkeep matrix

- Feed sugar syrup through dearth and winter ration via `settleApiaryWinterAndStorage`; prove feed ETA/starvation notices have live callers.
- Treat mites with `mite-treatment` doses and respect `mite_post_treatment_withdrawal_days`; verify `MITE_HEALTH_DEBIT_THRESHOLD` and efficacy/failure gaps.
- Inspect queen status and requeen after `annual_queen_failure_probability`; verify `requeening_recovery_days` and population decline.
- Site yards with `assessHiveSiting`, `geographyForageFactor` and a near-bloom move plan; verify `driftExposureForPlacement` and `contractBloomSpray`.
- Audit splits with `splitGate`, cleaning smoke-tainted supers, honey buyer standing and capture capacity as recovery alternatives.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Fail hive equipment/stand or storage ventilation; verify the real state mutation and no phantom extraction or capacity. |
| Misuse | Skip feed, dose mites late or wrongly, requeen without recovery, move hives without a plan, or place near a spray event; trace health/population consequences. |
| Wrong configuration | Set an unsecured yard, wrong placement, or caller-supplied mite/grade/price; verify rejection or priced consequence. |
| Contamination | Introduce smoke taint, chemical/pesticide residue, moisture or poor storage; trace grade degradation and refusal rather than caller relabeling. |
| Fire | Trace apiary/structure fire to colonies, honey lots, workers and liability; if no apiary-fire consequence exists, record the gap explicitly. |
| Spill | Trace syrup/treatment/chemical spill, containment, cleanup cost and forage/water spread; do not infer a spill from feed use alone. |
| Structural | Break hive/yard structure; verify colony loss, siting failure and repair cost. |
| Safety | Test beekeeper fallout, stock-route stinging, owner fatigue and spray exposure; verify incident/liability consequences. |

### Delayed degradation and spread

Prove or refute: mite load above the threshold drains health each tick and spreads to nearby colonies; dearth grace exhaustion starves a colony and weakens honey yield; queenless colonies lose population weekly; weak/undelivered colonies break pollination contracts and reduce crop benefit; bloom-spray drift lowers health and taints honey; grade C/processing honey is refused at every buyer; winter loss and high-water ids persist into the next season. Record worst-case snowball chains explicitly.

### Year-boundary checks

At day 365/year rollover, verify no silent reset of colony health, population, mites, syrup reserve, taint, grade, queen status, winter loss, high-water ids, contract history or buyer standing. A replaced colony must inherit no phantom premium, and a lost colony id must not be reused.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for starvation, mites above threshold, queen failure, dearth, spray drift, smoke taint, weak colonies and winter risk. Record `enablingTool` and whether it resolves.
- Compare feed, treat, requeen, split, reposition, clean storage, wait out withdrawal and harvest. Reconcile cash, labor, dose, feed and health/population gain.
- Trace `honey_extracted` lots through `honeyGrade`, `buyerStanding`, `buyerChannelGate` and `apiaryStorageQuality`; test tainted, grade C, processing and oversupply honey. Verify pollination settlement uses `POLLINATION_BOOKING_FEE_SHARE` when no colonies are delivered.
- Check hive value at sale through the implemented gates: verify `sellHiveColony` prices the live resale and `disposeColony` settles the dead-colony exit with refusal path, idempotent settlement and history preservation; a replaced colony inherits no phantom premium and a lost colony id is never reused.
- Attempt to erase grade/taint/mite history by relabel, alternate buyer, donation, processing, insurance, salvage, forced sale or ownership transfer. Every outlet must consume the same gate or a documented lawful fallback.
- Verify duplicate feed/treat/harvest/contract completions and replay cannot double-post cost, honey lots, fees or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Withhold sugar syrup through dearth/winter | Starvation, health/population loss and notices persist; no free reset. |
| N2 | Skip mite treatment past the damage threshold | Mite load and health debit progress and reach honey grade and sale. |
| N3 | Ignore a queenless colony | Weekly population decline, weak pollination and contract loss are explicit. |
| N4 | Place hives near a bloom spray | Drift exposure lowers health and taints honey; buyer refuses or downgrades. |
| N5 | Smoke-taint or wet-store honey | Grade C/processing outcome and oversupply discount reach every buyer. |
| N6 | Carry mites, taint and winter loss across rollover | No silent healing; high-water ids and buyer standing persist. |
| N7 | Relabel tainted honey or use another buyer/donation | Same grade/taint gate applies; no premium mint or NAV compounding. |
| N8 | Sell a live hive, then dispose a dead colony and reuse its id | `sellHiveColony` settles once with no phantom premium; `disposeColony` settles the exit; the lost id is never reused. |
| P1 | Feed, treat within withdrawal and requeen on time | Healthy colonies, real paid feed/dose cost, valid pollination delivery. |
| P2 | Reposition and clean storage before harvest | Bounded paid recovery restores grade truth without erasing history. |
| P3 | Prepare winter ration and retain high-water ids | Stronger spring survival and a valid next-season apiary without phantom colonies. |

Every finding must include its own positive/negative pair with exact public calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Audit only bees colonies, honey and pollination plus strictly coupled crops, spray work orders, buyers and neighbors; do not turn this into a general crop, finance or weather audit.
- Do not invent colony ids, honey lots, treatment constants, fire/spill paths or buyer gates. Honey lots, colony `B-<n>` ids and high-water marks must come from persisted state.
- Distinguish catalog `bees` identity from a colony id, from apiary-supply ids (`sugar-syrup`, `mite-treatment`), and an advisory projection from an actual colony death or honey sale.
- Do not treat a notice, helper or catalog value as live without a caller, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/animals/09-honey-bees/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, one neglected action, one delayed action, one severe/repeated failure, one cross-entity propagation case, one year-boundary case, one attempted recovery and one attempted bypass through another buyer, relabeling, donation, processing or forced sale.

# Consequence audit — fish pond

Audit the consequences of neglected, overstocked, underfed, drought-curtailed, badly timed or unsaleable fish ponds. This is a NON-catalog bounded enterprise implemented in `animal-enterprises.ts` with inventory product id `fish` and work-order `cropId: 'fish'`; `fish` is NOT an `ANIMAL_ID`. Start with current source truth, not historical findings or plan-prompt prose. Follow each omission from oxygen/water and feed through daily mortality, disease gaps, grade loss and carry-over to harvest and sale refusal.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `livestock.md`, `livestock-systems.md`, `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text as current truth.
2. Work source-first. Read `animal-enterprises.ts`, the catalog/animal schemas and the fish registry before `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat seeds `2` and `3`; use 730 days for year-boundary pond carry-over and `realism_v1` where weather/drought seams matter.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, the full check chain or live providers.
6. For each finding record: exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, proposed fix, and paired positive/negative regression scenarios.
7. Prior `prompt_results/` audits are historical. Produce a `Resolved since prior audit` subsection in `findings-and-fixes.md` naming each previously-reported finding as resolved (with implementing symbol) or still-open with current evidence.

## 2. Scope and per-asset coverage matrix

`fish` is an enterprise/product id, not a catalog species: `ANIMAL_IDS` and `ClosedAnimalIdSchema` reject `fish` as an animal id, while `buildFishPond`, `stockFishPond`, `harvestFishPond`, `sellFish` and `careForFishPond` use generated pond ids such as `POND-<yearIndex>-<n>`. Do not invent ids, species, grades or oxygen/disease mechanics.

| Asset / current id | Required coverage | Upkeep, feeding and water | Failure, spread and recovery focus |
|---|---|---|---|
| Pond `POND-<yearIndex>-<n>` | `buildFishPond`, `FishPondState`, structure condition/resale | Owned field, acres, installed year/day, `POND_CAPITAL_CENTS_PER_ACRE`, pond limit | Capital loss, field unavailable, duplicate pond, carry-over condition |
| Stocked pond `fingerlings` | `stockFishPond`, `fishPondStatus` | `MAX_FINGERLINGS_PER_ACRE`, feed cost, season `POND_SEASON_START_DAY`/`END_DAY` | Overstocking cap, out-of-season, already stocked, insufficient funds |
| Water and oxygen seam | `pondWaterSupplyL`, `POND_WATER_L_PER_ACRE_DAY`, `waterShortagePct` | Drought curtailment, wells/rights, delivered litres | Water shortage stress, hot/dry weather, low-oxygen alerts via `pondOxygenPct`/`POND_OXYGEN_ALERT_PCT`, paid aeration via `aerateFishPond` |
| Health and mortality | `advanceAquacultureNight`, `FISH_DAILY_MORTALITY_RATE`, `POND_MORTALITY_DISPOSAL_CENTS_PER_FISH` | `careForFishPond`, ration `plan`/`under`/`over`, health clamps | Starvation/feeding failure, disease pressure via `pondDiseasePressure`/`POND_DISEASE_ALERT_PCT`, paid treatment via `treatFishPond`, mortality debt, `survivalPct` floor |
| Fish lot `productId: 'fish'` | `harvestFishPond`, `sellFish`, `FISH_GRADE_MULTIPLIER`, `fishGrade` | Harvest work order, grade thresholds, `fishProvisionalPrice` | Unsaleable/dead fish, grade C discount, harvest/sell refusal, lien guard via `fishLienSaleGuard` (do not transfer the honey buyer gate to fish) |

Do not mark any row complete until every applicable failure has an explicit verdict for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Enterprise identity: `src/farmbench/catalog/schemas.ts#ANIMAL_IDS`, `#ClosedAnimalIdSchema` (explicitly rejects `fish` as an animal id); `src/farmbench/catalog/animals.ts#parseAnimalCatalog`. Confirm `fish` appears only as an enterprise/product id and work-order `cropId`.
- Pond state and constants: `src/farmbench/engine/animal-enterprises.ts#FishPondState`, `#AquacultureState`, `#POND_CAPITAL_CENTS_PER_ACRE`, `#FINGERLING_COST_CENTS`, `#FISH_FEED_CENTS_PER_FINGERLING`, `#FISH_GROWTH_DAYS`, `#FISH_LB_PER_FINGERLING`, `#FISH_CENTS_PER_LB`, `#FISH_PROVISIONAL_PRICE`, `#fishProvisionalPrice`, `#MAX_FISH_PONDS`, `#MAX_FINGERLINGS_PER_ACRE`, `#FISH_DAILY_MORTALITY_RATE`, `#POND_WATER_L_PER_ACRE_DAY`, `#POND_CARE_COST_CENTS`, `#POND_AERATE_COST_CENTS`, `#POND_OXYGEN_ALERT_PCT`, `#POND_DISEASE_ALERT_PCT`, `#POND_MORTALITY_DISPOSAL_CENTS_PER_FISH`, `#POND_RESIDUE_LB_PER_FISH`, `#FISH_GRADE_HEALTH_THRESHOLDS`.
- Build/stock/care: `src/farmbench/engine/animal-enterprises.ts#buildFishPond`, `#stockFishPond`, `#careForFishPond`, `#pondActionInSeason`, `#pondWaterSupplyL` (delivered litres persisted as `waterDeliveredLToday`), `#pondDroughtSeverity`, `#pondOxygenPct`, `#pondDiseasePressure`, `#aerateFishPond`, `#treatFishPond`, `#repairFishPond`.
- Night settlement: `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`, `#fishGrade`, `#fishPondStatus`, `#createFishHarvestWorkOrder`, `#harvestFishPond`, `#sellFish`.
- Public tools: `src/farmbench/tools/registry/crop-animal-expansion.ts` (`build_fish_pond`, `stock_fish_pond`, `harvest_fish_pond`, `sell_fish`, `get_fish_pond_status`, `manage_fish_pond`); `src/farmbench/tools/registry/crop-animal-expansion.ts` dispatchers call `careForFishPond` with `ration`.
- Pricing and sale path: `src/farmbench/engine/animal-enterprises.ts#FISH_GRADE_MULTIPLIER`, `#FISH_GRADE_MULTIPLIERS`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#GRADE_MULTIPLIERS` (distinct from the fish table); `src/farmbench/engine/lender.ts#fishLienSaleGuard` (implemented fish sale guard); `src/farmbench/engine/species-husbandry.ts#fishSpillContainmentQuote` (spill containment quote); `#buyerChannelGate` in `src/farmbench/engine/apiary-quality.ts` only for honey — do not transfer it to fish.
- Settlement: `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record pond ids, field/acres, installed year/day, fingerlings, growth days, health, survival, ration, last care, water delivered/shortage, residue, honey/fish lot ids and opening NAV.
2. **Trigger** — name the public omission, delay, overload, wrong ration, drought/weather exposure, bad timing or failure and the tool/action that can reach it.
3. **Immediate effect** — identify the first persisted health, survival, fingerling count, ration stamp, water shortage, notice, disposal ledger or liability mutation.
4. **Delayed degradation** — derive compounding mortality, health decline, stalled growth and debt under `FISH_DAILY_MORTALITY_RATE` with clamps and integer settlement.
5. **Spread** — trace the real coupling to the field/structure, water sources, weather, harvest work orders, inventory lots, buyers and shared labor/cash.
6. **Persistence** — prove what survives the next tick, phase and crop-year boundary, including pond condition, residue, past stocking year, water stamps and mortality disposal debt.
7. **Observation** — identify the first status/notice disclosing cause, severity, affected ids, deadline and enabling recovery before irreversible loss.
8. **Recovery** — identify the reachable paid action (`manage_fish_pond` care, ration correction, `aerateFishPond`, `treatFishPond`, `repairFishPond`, wait for water, rebuild/replace) with bounded gain and residual damage; prove retries cannot double-charge or double-heal.
9. **Value and refusal** — trace grade from `fishGrade`/`FISH_GRADE_MULTIPLIER` through `harvestFishPond` and `sellFish`; show dead, unsaleable, immature or grade C stock discounted or refused.
10. **Settlement** — reconcile fingerling/feed/care/disposal cash, inventory removal, liabilities and NAV exactly once across duplicate completion hooks and replay.
11. **Bypass attempts** — try relabeling a fish lot as another product, alternate buyer, donation, feed diversion, processing, insurance, salvage, forced sale or ownership transfer as alternate exits.
12. **Verdict** — classify each chain and the overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for fish ponds |
|---|---|
| 1. Triggerable and reachable | Public pond build/stock/care/harvest/sell and Night paths reach every feeding, water, overstocking, timing, oxygen-gap and mortality case; helpers alone do not count. |
| 2. Immediate and stateful | First material effect changes persisted `FishPondState`, health/survival/fingerlings, ration, water stamps, notice, inventory or liability. |
| 3. Progressive and bounded | Mortality, health decline and stalled growth worsen under clamped rates; no instant reset or unbounded integer. |
| 4. Propagating | Real paths reach field/structure, water sources, weather, work orders, inventory lots, buyers and shared cash/labor. |
| 5. Persistent | Pond condition, residue, past stocking year, water stamps, mortality debt and lot grade survive documented boundaries. |
| 6. Observable and actionable | `get_fish_pond_status`, `POND_WATER_SHORTAGE`, `POND_MORTALITY`, `POND_HEALTH_ALERT`, `POND_CARE_DUE` and `POND_HARVEST_READY` disclose cause, ids, deadline and enabling tool in time. |
| 7. Recoverable at real cost | Care, ration correction, water wait, rebuild and replacement are reachable, bounded and charged once; recovery does not erase history. |
| 8. Valued and refused correctly | Fish lots consume the same grade, dead-stock and quantity truth at every outlet; no premium relabel or weaker-outlet bypass. |
| 9. Settled and durable | Capital, fingerling/feed, care, disposal, sale, liabilities and NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A second pond cycle reaches terminal state without harness faults; guard paths fail safely and support cost is separate from economic viability. |

For each gate record the public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failure and delayed-consequence coverage

### Required upkeep matrix

- Build ponds only on owned, available fields under `MAX_FISH_PONDS`; prove capital and structure value settlement.
- Stock under `MAX_FINGERLINGS_PER_ACRE` within the published season; prove feed/fingerling cost and overstocking refusal.
- Care with `manage_fish_pond` at `POND_CARE_COST_CENTS` and track `ration`; prove `under`/`over` effects on growth and health clamps.
- Verify water delivered against `POND_WATER_L_PER_ACRE_DAY`, drought curtailment and `waterShortagePct`; verify the dissolved-oxygen gate through `pondOxygenPct`, `POND_OXYGEN_ALERT_PCT` and paid `aerateFishPond` recovery at `POND_AERATE_COST_CENTS`, with refusal/recovery path and history preservation — not a free reset.
- Audit `fishProvisionalPrice` binding, harvest work orders and grade thresholds as alternatives to distressed sale.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Fail pond structure, water source or harvest capacity; verify real state mutation and no phantom pond or harvest slot. |
| Misuse | Overstock beyond cap, set ration `over`/`under`, stock or harvest out of season, or skip care; trace health, survival and growth consequences. |
| Wrong configuration | Bind a harvest order to the wrong field/status, set caller-supplied grade/price, or stock a non-integer count; verify coded refusal. |
| Contamination | Introduce chemical/feed residue or dead stock into a lot; trace persistence and refusal rather than caller relabeling. |
| Oxygen/aeration / water quality | Verify `pondOxygenPct` alerts at `POND_OXYGEN_ALERT_PCT` and paid `aerateFishPond` recovery; prove the oxygen readout, alert and aeration stamp persist and a caller label cannot clear them. |
| Fire | Trace fire to pond structure/feed/worker state; if no pond-fire consequence exists, record the gap explicitly. |
| Spill | Trace feed/chemical spill into pond water, containment via `fishSpillContainmentQuote`, cleanup cost and water/field spread; do not infer a spill from feed cost alone. |
| Structural/disease | Break pond structure and verify `repairFishPond` paid recovery with bounded effect; verify the disease path through `pondDiseasePressure`/`POND_DISEASE_ALERT_PCT` and paid `treatFishPond` — not a free heal. |

### Delayed degradation and spread

Prove or refute: skipped care lowers health and raises `FISH_DAILY_MORTALITY_RATE` stress; `ration: 'over'` adds shortage stress while `under` halves growth; drought/well curtailment spreads from pond to other water users; uncollected deaths post disposal debt; grade falls with health and immature growth; dead/unsaleable fish are refused at sale. Record worst-case snowball chains explicitly, including small feed lapses compounding into mass mortality and a refused load.

### Year-boundary checks

At day 365/year rollover, verify no silent reset of pond condition/resale value, `installedYearIndex`, `stockedYearIndex`, growth days, residue, water stamps, mortality debt or lot grade. A carry-over pond may finish grow-out early next season, but a fresh cycle must still respect the season gate and no id/grade may be laundered.

## 7. Observation, recovery, valuation and anti-laundering

- Identify earliest actionable observation from `fishPondStatus`, `get_fish_pond_status` and notices for water shortage, mortality, health, care due and harvest ready. Record `enablingTool` and whether it resolves.
- Compare care/ration correction, water wait, rebuild and replacement. Reconcile cash, labor, feed, disposal and health/growth gain.
- Trace `honey` never: fish lots use `FISH_GRADE_MULTIPLIER` and `settledLotPriceCents`; `sellFish` refuses `DEAD_FISH_NOT_SALEABLE`, `INSUFFICIENT_INVENTORY`, `INVALID_QUANTITY`. Test dead, grade C, immature and oversold lots; verify no other buyer gate is invented.
- Check buyer refusal through the implemented gate: verify `fishLienSaleGuard` alongside `sellFish` (`DEAD_FISH_NOT_SALEABLE`, `INSUFFICIENT_INVENTORY`, `INVALID_QUANTITY`) with refusal path, idempotency and history preservation; do not transfer the honey `buyerChannelGate` to fish.
- Attempt to erase grade/dead-stock history by relabel, alternate product/buyer, donation/feed diversion, processing, insurance, salvage, forced sale or ownership transfer. Every outlet must consume the same gate or a documented lawful fallback.
- Verify duplicate care, harvest work-order completion, sale and replay cannot double-post feed cost, disposal, lot removal or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Overstock a pond beyond `MAX_FINGERLINGS_PER_ACRE` | Coded refusal; no phantom stock or revenue. |
| N2 | Skip care and set ration `over`/`under` | Health/growth/mortality consequences progress and persist; no free reset. |
| N3 | Curtail water via drought/wells | `waterShortagePct` and stress raise mortality and disposal debt. |
| N4 | Harvest without an active matching work order | `WORK_ORDER_REQUIRED`/`WORK_ORDER_NOT_ACTIVE` refusal; no lot mint. |
| N5 | Sell dead or unsaleable fish | `DEAD_FISH_NOT_SALEABLE` refusal; no cash mint or relabel bypass. |
| N6 | Carry pond, grade and mortality debt across rollover | No silent healing; carry-over harvest respects the season gate. |
| N7 | Relabel a grade C lot and sell at another outlet | Same fish grade multiplier applies; no premium mint or NAV compounding. |
| N8 | Let oxygen crash and disease pressure breach its alert | `POND_OXYGEN_ALERT_PCT`/`POND_DISEASE_ALERT_PCT` fire; `aerateFishPond`/`treatFishPond` recover at paid, bounded cost; the alerts and stamps persist. |
| P1 | Stock in season at cap with `ration: 'plan'` and timely care | Healthy growth, real fingerling/feed/care cost. |
| P2 | Correct ration and care before harvest | Bounded paid recovery preserves grade truth and avoids wider loss. |
| P3 | Maintain pond structure and carry-over water across years | Valid next-season pond without phantom stock or reset grade. |

Every finding must include its own positive/negative pair with exact public calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Audit only fish ponds, their water/feed/growth/mortality seam and strictly coupled fields, work orders, inventory and buyers; do not turn this into a general crop, finance or weather audit.
- `fish` is NOT an `ANIMAL_ID`: do not invent animal ids, species, grades or honey-style transfer rules. Dissolved oxygen, fish disease and the fish sale guard are implemented (`pondOxygenPct`, `pondDiseasePressure`, `fishLienSaleGuard`): verify each gate's refusal path, idempotency and history preservation; report any remaining seam as a gap. Generated pond ids and `FISH-<pondId>-<year>-<day>` lot ids must come from persisted state.
- If a mechanic is absent (dissolved oxygen, fish disease, dedicated fish buyer), report the gap explicitly; do not infer it from water delivery, health decline or honey gates.
- Distinguish `FISH_GRADE_MULTIPLIER` from general `GRADE_MULTIPLIERS`, and enterprise product `fish` from any catalog animal id.
- Do not count helpers, notices or capabilities as live without callers, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/animals/10-fish-pond/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats (including non-catalog `fish` identity).
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, one neglected action, one delayed action, one severe/repeated failure, one cross-entity propagation case, one year-boundary case, one attempted recovery and one attempted bypass through another buyer, relabeling, donation, processing or forced sale.

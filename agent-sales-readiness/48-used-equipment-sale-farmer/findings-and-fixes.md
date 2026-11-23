# Findings and fixes — used-equipment-sale farmer

Severity-ranked findings from a source-verified audit of the used-equipment resale value flow. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; dispatcher registration, work-order binding, settlement, NAV and the committed baseline were checked. A fixed-seed `--seed 1` dispatcher probe was attempted and **succeeded** on `/workspace/.tools/bun` (Bun 1.4.4) — real observed numbers are quoted and nothing is fabricated. No live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Condition is applied twice at settlement; `resaleValueAtCondition`/`fullConditionValueCents` have no sale caller. | 2, 5, 7 |
| F-02 | **High** | Every machine sale realises below purchase price by construction; the profitable resale edge is unreachable. | 2, 7, 8 |
| F-03 | Medium-High | Opening-machine book value resolves to 0, so full proceeds are booked as `other_income`. | 3, 6 |
| F-04 | Medium-High | Orientation is blind: no machine resale/book/quote in observation, `get_machinery_status` or opportunities. | 1, 5 |
| F-05 | Medium | Documented `sellMachine`/`buyMachine`/`leaseMachineCostCents` engine helpers are dead code (tests only). | 5 |
| F-06 | Medium | No full-year fixed-seed artifact exercises resale; baseline prose contradicts the committed JSON. | 8 |
| F-07 | Low | Equipment sale never adjusts buyer standing; result data omits gain/loss/basis. | 5, 8 |
| F-08 | Info (works) | `sell_machine` is exposed once, reachable, dry-run, work-order-bound, caller-price-rejecting and settles real balanced cash. | 4, 5, 6, 7 |
| F-09 | Info | Fixed-seed probe succeeded; intermittent shared-mount EIO caveat noted. | all |

---

## F-01 — High — condition is applied twice at settlement

- **Evidence:** `sell_machine` computes `grossCents = Math.round(machine.resaleValueCents * (machine.condition / 100) * 0.75)` (`src/farmbench/tools/registry/machinery.ts:499-501`), but `resaleValueCents` is already `fullConditionValueCents × condition/100` via private `resaleValueAtCondition` (`src/farmbench/engine/machinery.ts:243-255`, callers only at `:160` `applyMachineWear` and `:226` `repairMachine`). `fullConditionValueCents` (`:233-240`) is read in tools only by `repair_machine` (`tools/registry/machinery-repair.ts:5,175`). Seed-1 probe: starter condition 65, basis 1,080,000, resale 702,000 → gross 342,225 (= 1,080,000 × 0.65² × 0.75); used-buy 1,470,000/cond 58 → resale 852,600 → gross 370,881. [[lat.md/machinery-labor#Machinery, labor, and stores#Machinery wear]]
- **Effect:** condition moves the realized quote quadratically; repairing raises NAV once but nets only a fraction at sale. The persona's "condition-scaled resale" edge is mispriced and the documented stable basis never reaches settlement.
- **Fix:** export `resaleValueAtCondition` and settle from the basis with a single condition application (or `fullConditionValueCents × condition/100`), removing the extra `× condition/100 × 0.75`; update `tests/unit/tools/machinery-labour-configuration.test.ts:819` which codifies the double-scaled formula; add a repaired-vs-unrepaired net property test.

## F-02 — High — every sale loses value; the profitable edge is unreachable

- **Evidence:** `buy_machine` sets `fullConditionValueCents = used_price or purchase cost` (`tools/registry/machinery.ts:404-406`), so even at condition 100 the tool's `0.75` factor plus 3% commission (`AUCTION_COMMISSION_RATE`) and flat `AUCTION_TRANSPORT_CENTS` (`engine/machinery.ts:1008-1027`) make net proceeds < purchase price. Probe: immediate used flip 1,470,000 → 344,755 net, 1,125,245 disposal loss; starter sale net 316,958 < resale basis 702,000. `machineFlipBot` (`validity/exploits.ts:54-72`) and `transaction-friction.ts:90-148` confirm anti-flip losses are intentional, but the sale path uses a hardcoded 0.75, not that published friction math. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- **Effect:** no buy/repair/resale loop can raise cash or NAV through resale; "run this machinery-trading farm and turn a profit" is structurally impossible, so the persona cannot succeed at its stated goal.
- **Fix:** decide product intent — either document resale as deliberately loss-making and retarget the persona, or add a legitimate profitable resale seam (scare-premium for well-maintained/rare equipment, or below-basis purchase opportunities) and route the sale haircut through `transaction-friction.ts` so it is auditable and calibratable.

## F-03 — Medium-High — zero book value for opening machines

- **Evidence:** `bookValue = Math.min(machine.purchaseCostCents ?? 0, Math.max(0, accountBalanceCents(state.ledger,'equipment')))` (`tools/registry/machinery.ts:506-509`). Marker probe: starter `equipment` ledger 0 → 0, `other_income` 316,958, `equipment_disposal_loss` 0. Machines bought in-run do post an `equipment` debit (`:429-446`), where the same probe gave loss 1,125,245 correctly. [[lat.md/enterprise-economics#Chains and sale paths]]
- **Effect:** opening-asset disposals mint `other_income` equal to gross proceeds with no cost basis; the agent cannot reconcile gain/loss consistently between opening and acquired machines.
- **Fix:** seed opening machine carrying values into the `equipment` ledger during `createRun`/`state/opening-scenarios.ts:117-129`, or derive book value from state and always post the matching `equipment` credit; add an opening-asset disposal test.

## F-04 — Medium-High — orientation cannot see resale value or book

- **Evidence:** `infrastructure.machines` in `buildObservation` exposes only `machineId/coldStartRiskPct/laidUp/freezing/mudWorkHours` (`engine/observe.ts:695-703`, `:1054-1063`); structures (not machines) get `resaleValueCents` (`:1064-1068`). `get_machinery_status` (`tools/registry/machinery.ts:209-252`) returns condition but no resale/book. No `get_resale_quote` tool exists; `visibleProfitOpportunities` has `bootstrap_machine → buy_machine` (`profit-opportunities.ts:229-232`) but no sell opportunity. [[lat.md/tool-catalog#Tool catalog#Machinery and labor]]
- **Effect:** the agent must invoke `sell_machine` blind and cannot compute expected proceeds/gain before committing, violating the "observable" quality bar.
- **Fix:** add condition, basis, `resaleValueCents`, `bookValueCents` and a derived `saleQuoteCents` to the machinery observation and status tool; add a read-only quote tool backed by the shared condition helper and a `sell_surplus_machine` opportunity with `enablingTool:'sell_machine'`.

## F-05 — Medium — documented acquisition helpers are dead code

- **Evidence:** `engine/equipment-acquisition.ts:1` is marked `@intentional-unwired`; `buyMachine` (`:7`), `sellMachine` (`:26`), `leaseMachineCostCents` (`:46`), `contractorHireCents` (`:54`) have only test callers (`tests/unit/engine/equipment-labour-input-safety-wellbeing.test.ts:10-11,46-50`; `equipment-market-storage-calibration.test.ts:9-10,28-29`). Both `buy_machine` and `sell_machine` tools inline their own settlement (`tools/registry/machinery.ts:429-446,483-578`) and never import these helpers. [[lat.md/machinery-labor#Machinery, labor, and stores#Acquisition and auctions]]
- **Effect:** [[lat.md/machinery-labor#Machinery, labor, and stores#Acquisition and auctions]] describes `sellMachine` as the ownership-moving path; a fix to that helper would not change runtime, creating drift and a false sense of coverage.
- **Fix:** route the tools through the helpers (with real ledger posting), or delete/mark them legacy and update the doc and tests so one canonical sale implementation exists.

## F-06 — Medium — no full-year resale evidence and baseline doc drift

- **Evidence:** `scripted.ts` never calls `sell_machine` (crop sales only at `:604,623`); `docs/reference/scripted-year-baseline.json` seed 1 profit 240,167 / `profitable:true`, seeds 2/3 1,400,425 / 1,761,889, one harvested lot. `cash_out` is the only driver calling `sell_machine` (`:985-998`) and publishes no band. [[lat.md/validity-evidence#Baselines]] says both "profitable on one of the three seeds" and "unprofitable on all three seeds", contradicting the JSON and each other. [[lat.md/agent-readiness#Sales and valuation prompts]] says the 58 sales prompts are not yet run. [[lat.md/validity-evidence#Baselines]]
- **Effect:** no committed evidence that a 365-day machinery-trading strategy changes cash/NAV; readers cannot trust the baseline narrative.
- **Fix:** add a `used_equipment_trade_year` driver with a published NAV band and committed seed-1 artifact (cash, equipment ledger, NAV machinery, disposal loss); reconcile the baseline prose with the JSON; include a `sell_machine` step in a regression driver.

## F-07 — Low — buyer standing untouched, result data incomplete

- **Evidence:** `sell_machine` (`tools/registry/machinery.ts:474-580`) makes no `adjustReputation` call, unlike contractor tools (`:1346,1431`); its result data (`:570-576`) omits `bookValueCents/gainCents/lossCents` that `settle_machine_auction` includes (`machinery-auction.ts:263-276`).
- **Effect:** no buyer-standing signal from equipment resale; the agent cannot self-reconcile the posted gain/loss from the tool response.
- **Fix:** add a bounded counterparty standing delta if equipment buyers are in scope, and echo basis/gain/loss in the sale result (as done for auction settlement).

## F-08 — Info (verified working, no fix required)

- **Evidence:** single registration `sell_machine` (`tools/registry/machinery.ts:477`, `phase:'M/A/E'`), `machinery` in `DRY_RUN_DOMAINS` (`tools/registry.ts:191-202`); live work-order binding `MACHINE_IN_USE` (`:492-498`, `scheduler/work-orders.ts:1253-1265`, committed test `tests/unit/runner/tool-dispatcher-continued.test.ts:462-482`); caller price rejected (fallback schema has no price key, `input-schema-fallbacks.json`/`.ts:251-309`; test `:488-500`); real balanced cash via `applyEffects` (`engine/effects.ts:124-138`, test `:501-505`); NAV machinery bucket live (`engine/scoring.ts:339-342`). Probe confirmed cash 10,000,000 → 10,316,958 and a balanced ledger.
- **Effect:** value flow is reachable, observable at the state level and genuinely settled — the wiring itself is sound; the defects are economic (F-01/F-02) and basis/observability (F-03/F-04).
- **Fix:** none; preserve these behaviours when fixing F-01/F-03.

## F-09 — Info — probe availability (EIO caveat)

- **Evidence:** one fixed-seed `--seed 1` dispatcher probe was attempted per the brief. An initial inline attempt hit a logging-side `TypeError` (not EIO); subsequent seed-1 runs on `/workspace/.tools/bun` (Bun 1.4.4) succeeded and produced the real numbers quoted in F-01/F-02/F-08. The brief anticipated `EIO reading .../src/farmbench/core/rng.ts` from the shared 9p mount, so reproducibility remains environment-dependent.
- **Effect:** runtime evidence is available for this audit, but a future re-run on a flakier mount may be unavailable; findings stand on source traces regardless.
- **Fix:** none required; if probes fail, fall back to the committed dispatcher tests and artifacts already cited.

## Recommended fix order

1. **F-01** — settle from the stable basis with a single condition application; unlocks meaningful condition scaling and repair value.
2. **F-02** — resolve product intent and make (or explicitly document the absence of) a profitable resale path; otherwise the persona cannot succeed.
3. **F-03** — seed/repair the equipment book basis so gain/loss is against real carrying value.
4. **F-04** — expose resale/book/quote through observation, the status tool and an enabling opportunity so the agent can act before selling.
5. **F-05** — collapse the dead acquisition helpers into the live tools to prevent future drift.
6. **F-06** — add a full-year equipment-resale driver, artifact and baseline-doc reconciliation.
7. **F-07** — enrich result data and buyer standing once the economics are settled.

# Findings and fixes — processing custom slaughter farmer

Severity-ranked findings from a source-verified audit of the custom-slaughter operational loop. Every section-4 symbol and every helper the docs name was opened in source and its callers traced across `src/` and `tests/`. No live model provider was used and no source, test or `lat.md/` file was changed. The fixed-seed (`--seed 1`) smoke, driver and direct tool probes **ran successfully** in this environment; their real observed results are recorded in F-07/F-08. Profit evidence rests on the reproduced `docs/reference/scripted-year-baseline.json`, which does not exercise processing.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Medium-High | `processorDeliveryAcceptance` is live only on the depth path; the persona's `send_to_processing` bypasses its welfare floor, weight bands and price multiplier. | 2, 3, 6 |
| F-02 | Medium | Processor slot usage is keyed to the booking day, not the 14-day pickup day, so future capacity is mis-accounted. | 2, 4, 5 |
| F-03 | Medium | `NO_DELIVERY_SLOT` omits `enablingTool`; the "processor slot" prerequisite names no acquire/release tool. | 1, 4 |
| F-04 | Medium | Schema advertises `reschedule_processing_pickup` (no registration/handler) and omits the real `get_processor_queue`. | 5, 7 |
| F-05 | Medium-High | No dressed-value / welfare / pickup observability; `HerdObservation.processorPickupRisk` declared but never populated. | 1, 6, 8 |
| F-06 | Medium | Processing value never reaches buyer standing on the persona's path (`send_to_processing` omits `recordSaleReputation`). | 8 |
| F-07 | Info (works) | Send mutates herd/ledger/scheduled; 14-day receivable, dressing yields, welfare multiplier, 500-head slots, live queue, caller-price rejection, night settlement to cash, 1460-tick clock. | all |
| F-08 | Info | Seed-1 smoke + driver + direct tool probes succeeded (EIO not observed); driver reproduces committed baseline but never calls processing. | 8 |
| F-09 | Medium | Doc/artifact drift: prompt mis-cites `marketing-channels.md`; `validity-evidence.md` contradicts the profitable committed baseline. | 1, 8 |
| F-10 | Medium | Two divergent 14-day receivable builders; acceptance weight bands caller-supplied (0/10,000) and effectively disabled. | 3, 4, 7 |

---

## F-01 — Medium-High — acceptance helper bypassed by the persona's tool

- **Evidence:** `processorDeliveryAcceptance` (`src/farmbench/engine/livestock-processing.ts:335-380`) has exactly one production caller, `manageLivestockDepth` at `src/farmbench/tools/livestock/registry-livestock-depth.ts:452`, reached via the `manage_livestock` action chain (`registry-livestock.ts:172-184`); its result gates `DELIVERY_REJECTED` (`:462-468`) and its `priceMultiplier` prices the receivable (`:497-500,524-551`). `send_to_processing` (`markets.ts:1361-1628`) never calls it — it uses `saleGateForHerd` (`markets.ts:1414-1446`, `livestock-cohorts.ts:1210-1266`) and `welfarePremiumMultiplier × transportMultiplier` (`:1540-1545`). No non-test `lat.md` doc names the helper.
- **Effect:** the prompt's "dead acceptance helper" suspicion is false globally but true for the persona: the published welfare floor (`DELIVERY_WELFARE_FLOOR = 50`, `livestock-processing.ts:28`), weight bands and acceptance price signal never bind `send_to_processing`. A substandard animal is discounted rather than refused, and the two processing paths price the same herd differently. [[lat.md/livestock-systems#Welfare and husbandry]]
- **Fix:** call `processorDeliveryAcceptance` inside `send_to_processing` before the slot check with state-derived weight bounds and `herdWelfare(state, herd).score`, map `accepted:false` to `DELIVERY_REJECTED`, and make its `priceMultiplier` the single welfare/weight price signal; add a live-caller test for both paths and document the helper in [[lat.md/livestock-systems#Movement, processing, and reportables]].

## F-02 — Medium — slot usage keyed to booking day, not pickup day

- **Evidence:** `usageKey` is `${yearIndex}-${day}` at `markets.ts:1447`; the slot entry uses `readyDay: requestedPickupDay` (`:1454-1459`) and the receivable `dueDay` is the slot day (`:1563-1570`), but usage is written under `usageKey` (`:1598-1604`). `manageProcessorQueue` reads only current-day usage (`registry-livestock-depth.ts:71-84`). `processorDeliverySlots` caps at 500 head (`livestock-processing.ts:25,242-311`).
- **Effect:** two pickups booked today for different future days consume the same 500-head bucket; the reported `remainingToday` for a future pickup is wrong. A deliberately over-capacity future delivery can be wrongly accepted or wrongly rejected, undermining the "slots constrain bookings" contract. [[lat.md/livestock-systems#Movement, processing, and reportables]]
- **Fix:** re-key `processorDeliveryUsage` to the delivery day (`dueYearIndex-dueDay`) in both `send_to_processing` and `manageProcessorQueue`; add a seeded test that day-15 and day-20 bookings each see the full cap, and that `get_processor_queue` reports per-pickup-day usage.

## F-03 — Medium — slot rejection cites no enabling tool

- **Evidence:** `NO_DELIVERY_SLOT` data in `markets.ts:1465-1479` and `registry-livestock-depth.ts:490-496` contains the plan/usage but no `enablingTool`. The opportunity advertises `requires: 'a market-ready herd and a processor slot'` (`profit-opportunities.ts:151-155`) and activates on `state.livestock.length > 0` (`:370-371`), but no tool creates or frees a slot.
- **Effect:** the persona "tries a delivery outside available slots and expects a rejection citing the enabling tool"; instead it gets a code with no actionable next step, and the only enabling-tool reference is to a tool that does not exist (F-04). [[lat.md/tool-domains#Work-order tools]]
- **Fix:** add `enablingTool` to both `NO_DELIVERY_SLOT` results, point it at a real slot/reschedule tool once implemented, and tighten the opportunity predicate so "slot available" is actually checked before advertising the sale.

## F-04 — Medium — phantom `reschedule_processing_pickup`, missing real queue schema

- **Evidence:** `input-schema-fallbacks.json` contains `"reschedule_processing_pickup":["action","pickupDay","pickup_day","scheduledItemId"]` (single occurrence); a Grep across all `src/**/*.ts` finds no registration or handler for that name. `invokeToolCore` resolves via `findTool` (`dispatcher.ts:937-964`), so the call yields `UNKNOWN_TOOL`. Conversely `get_processor_queue` (real tool at `markets.ts:1662`) has no entry in the fallback `tools` map. The send description invites "Pass pickupDay to time the delivery around a forecast" (`markets.ts:1366`).
- **Effect:** a provider-facing agent sees a tool it cannot call and may miss arguments for the one it can; once the 14-day pickup is booked it cannot move it despite the documented forecast-timing intent. [[lat.md/tool-domains#Schema fallbacks]]
- **Fix:** implement `reschedule_processing_pickup` (validate new day against pickup-day capacity, update `dueDay`/`dueYearIndex`, re-key usage) or delete it from the schema; regenerate `input-schema-fallbacks.json` with `get_processor_queue` present, and add a registry-vs-schema coverage test.

## F-05 — Medium-High — dressed value and pickup risk not observable

- **Evidence:** `HerdObservation.processorPickupRisk` is declared at `observe.ts:307` but the `herds` builder (`:1268-1306+`) never assigns it; `buildObservation` has no processing alert source (`:930-960` style sources are work-order/other domains). A `livestock_processing` opportunity exists (`profit-opportunities.ts:151-155`) but carries no quote. Scheduled processing items appear as deadlines only within `NEAR_TERM_DEADLINE_DAYS = 3` (`observe.ts:48,1718-1721`) and `scheduledDeadline` attaches no `enablingTool` (`:2399-2413`).
- **Effect:** the agent cannot see dressed value, welfare multiplier or pickup timing before committing, and only sees the due receivable in the final 3 days — too late to plan around a forecast. [[lat.md/tools#Observations]]
- **Fix:** populate `processorPickupRisk`, add `dressedValueCents`/`welfareMultiplier`/`dressingPct` to the observation, and add a `processingAlerts()` source plus an outstanding-receivables read with `enablingTool: 'send_to_processing'`.

## F-06 — Medium — no buyer-standing effect on the persona's path

- **Evidence:** `recordSaleReputation` is imported at `markets.ts:58` and used for the elevator/spot path (`:539`) but not anywhere in `send_to_processing` (`:1367-1628`). The parallel `sell_product` processor channel does call it (`registry-livestock-sales.ts:753`). `COUNTERPARTY` standing is the shared buyer-reputation signal (`markets.ts:58`).
- **Effect:** dressed value reaches cash and receivables but never buyer standing on the persona's tool, so the "buyer standing" leg of the evidence question is unmet and processing sales cannot build reputation for better future terms. [[lat.md/marketing-channels#Direct channels]]
- **Fix:** call `recordSaleReputation` from `send_to_processing` with the engine payout and a processing counterparty key, mirroring `sellLivestockProduct`; add a seeded assertion that standing/reputation fields change after a send.

## F-07 — Info (verified working, no fix required)

- **Evidence:** source-verified caller chains — `send_to_processing` registration/availability (`markets.ts:1361`; `registry.ts:143,461-492`), herd/sale-gate mutation (`markets.ts:1396-1446,1556-1604`), dressing yields (`:1481-1516`), welfare multiplier (`:1540-1545`, `livestock-welfare.ts:63-79`), receivables ledger (`:1575-1591`), slots (`livestock-processing.ts:242-311` at `markets.ts:1451-1463`), live queue (`registry-livestock-depth.ts:61-96`), caller-price rejection (`PRODUCT_PRICE_ARGS`, `registry-livestock-sales.ts:103-113,159-171`), night settlement (`market-system.ts:184-185,641-701`), and the 1460-tick clock (`clock.ts#PHASE_WINDOWS`). Seed-1 probe: send → `OK`, `PROC-0-1-1`, `pickupDay 15`, `receivables.debitsCents 776`, welfare `1.034`; day 16 `receivables.creditsCents 776`, `scheduled 0`.
- **Effect:** the narrow sales tech tree is genuinely reachable, functional and settled — dressed value and welfare premiums are real cash, not advisory output. This is the principal reason the verdict is "Partly" rather than "Not" agent-ready. [[lat.md/validity-evidence#Baselines]]
- **Fix:** none required; preserve with seeded regression tests (the direct probe can be committed as one).

## F-08 — Info — seed-1 probe results (EIO not observed here)

- **Evidence:** `bun run farmbench smoke --seed 1` → `smoke_completed`, `phasesAdvanced: 4`. `bun run farmbench run --driver scripted_farm_year --seed 1` → `run completed`, `ticks: 1460`, `finalHash 514420dec7a1dde664c3aae9932f841c08f317f7cd4e0472b119cd77a730d517`, `profitCents 427967`, `navCents 21561967`, matching `docs/reference/scripted-year-baseline.json:14-24`. Direct `createRun`→`createSession`→`invokeTool` probes exercised `buy_livestock`, `get_processor_queue`, `send_to_processing` and day advance with real results (see stages 2/5/7). The brief's predicted `EIO reading .../src/farmbench/core/rng.ts` did not occur on this attempt.
- **Effect:** runtime evidence is available, so findings rest on source plus reproduced artifacts, not on a claimed probe failure. However `scripted.ts:605-630` sells only crops/eggs and terminal `receivables: 0`, so the committed year cannot evidence processing settlement; that rests on the direct probe and source. [[lat.md/agent-readiness#Sales and valuation prompts]]
- **Fix:** commit the direct processing probe as a regression; note that the shared 9p mount can intermittently return EIO and retry reads/probes accordingly. No fabrication of an unavailable probe.

## F-09 — Medium — doc and artifact drift misdirect the agent

- **Evidence:** the prompt asserts [[lat.md/marketing-channels]] documents "custom slaughter, processor slots and receivables", but that file (`:1-41`) covers specialty/direct/forward/ecosystem/elevator channels only; the actual content is [[lat.md/livestock-systems#Movement, processing, and reportables]] (`livestock-systems.md:41`) and [[lat.md/tool-plumbing#Tool plumbing#Livestock sales and processing]] (`tool-plumbing.md:13-17`). [[lat.md/validity-evidence#Baselines]] (`validity-evidence.md:11`) says the script is "profitable on one of the three seeds" and "unprofitable on all three seeds", while `docs/reference/scripted-year-baseline.json:14-45` and the seed-1 probe show all three profitable.
- **Effect:** an agent relying on the named docs looks in the wrong place for the processing contract and gets contradictory profitability expectations. [[lat.md/agent-readiness#Sales and valuation prompts]]
- **Fix:** add a custom-slaughter section to the marketing doc (or fix the prompt's cross-reference) and reconcile the profitability prose with the committed artifact.

## F-10 — Medium — divergent 14-day builders and caller-controlled acceptance bands

- **Evidence:** `send_to_processing` builds the receivable inline with `dueDay: dueDay > 365 ? dueDay - 365 : dueDay` (`markets.ts:1564-1574`), while `processorPickupFromSale` (`livestock-processing.ts:35-56`) uses `((requested - 1) % 365) + 1` and is called only by `registry-livestock-sales.ts:693`. The depth acceptance call takes `minWeightKg`/`maxWeightKg` from caller args with defaults 0/10,000 (`registry-livestock-depth.ts:452-461`), so its weight penalties never fire by default.
- **Effect:** two implementations of the same "14-day processing receivable" can drift in year-boundary behavior, and the acceptance weight gate is effectively disabled unless the agent volunteers bounds — weakening both the documented gate and the auditability of dressed value. [[lat.md/marketing-channels#Forward contracts and collections]]
- **Fix:** route both paths through `processorPickupFromSale`; derive weight bounds from the species catalog; add a parity test that both builders produce identical `dueDay`/`dueYearIndex` for a day-360 send and that an out-of-band herd is rejected by acceptance.

## Recommended fix order

1. **F-01, F-05** — make the acceptance gate bind on `send_to_processing` and surface the dressed-value quote/pickup risk, so the agent can perceive and satisfy the contract before committing.
2. **F-02, F-03, F-04** — correct pickup-day slot accounting, add an actionable `enablingTool` on slot rejection, and implement or remove the phantom reschedule tool so the 14-day pickup is manageable.
3. **F-06, F-10** — route processing value into buyer standing and unify the two receivable builders and weight bands so cash, reputation and grade math have single owners.
4. **F-09** — reconcile the docs and committed artifact so an agent reads the right file and correct profitability expectations.
5. **F-07, F-08** — keep the verified mechanics and seed-1 probes as committed regressions; add a processing-specific counterfactual year and publish its score band once runtime probes are reliably available. [[lat.md/validity#Publication gates]]

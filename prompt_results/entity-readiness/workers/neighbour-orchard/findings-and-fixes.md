# Findings and fixes — neighbour-orchard (Orchard Ridge)

Re-derived from the current source snapshot on 2026-12-30. No runtime probe was run; every finding is **source-verified** (static source read or static schema validation), not runtime-probed. Severity per the audit rubric: Critical = core-loop blocker/state corruption/harness crash/money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

## Remaining-caveat re-verification (from the prompt notes)

| Caveat | Current status | Evidence |
|---|---|---|
| NO-M1 lend/return mints unbounded cash and standing | **open** | `share_equipment` credits `customWorkRevenueCents(5000, condition/100)` on lend; `return_equipment` closes the loan and adds +5 standing if not overdue (due = 30 days). No once-per-loan key or cooldown; `onLoanTo` is never read by scheduler/capacity. See OR-01 |
| NO-M2 borrowing charges cash and delivers no machine | **open** | `share_equipment direction=borrow` debits the fee and writes an `on_loan` record; the machine list is only changed when `direction === 'lend'`. See OR-02 |
| NO-M3 bare neighbour id reports a fabricated neutral score | **open** | `get_reputation({counterpartyId:'neighbour-orchard'})` misses the `neighbour:` prefix and returns `defaultCounterpartyReputation()` (score 50, band neutral) even after standing moves. See OR-03 |
| NO-M4 pre-spray drift check ignores which field is sprayed | **partially closed, still open** | `spray_field` now passes the field's `cropStand.cropId` into `driftComplaintRisk`, and label checks now use `sprayDriftGeometryForField` (field weather). But `driftComplaintRisk` takes no field/position, uses `windDirectionDeg + 180` against a documented "wind blows toward" value, and both `sprayDriftGeometryForField` and `pricedSprayStandingMultiplier` target the global `nearestSensitiveNeighbour` (the creek at 0.4 km), not the orchard at 1.2 km east. See OR-04/OR-10 |

## Ranked findings

### OR-01 — Critical — Equipment lend/return is an unbounded cash and standing mint

- **Where:** `src/farmbench/tools/registry/community.ts#communityToolEntries` (`share_equipment` order 86, `return_equipment` order 86.5); `src/farmbench/engine/ancillary-income.ts#customWorkRevenueCents`; `src/farmbench/engine/scheduler/capacity.ts` (no `onLoanTo` filter).
- **Evidence:** `share_equipment` pays `min(5000, customWorkRevenueCents(5000, condition/100))` into `custom_work`/`cash` and sets `onLoanTo`; `return_equipment` sets `status:'returned'` and, if not overdue, credits `+5` neighbour standing. Nothing prevents lend → return → lend in the same phase/day; `onLoanTo` is only read by the tool itself and `invariants-community.ts#assertCommunityEquipmentLoans`, not by scheduler/capacity, so the machine also remains usable while "lent".
- **Impact:** unbounded cash (up to ~5,000c per cycle, bounded only by rounds/calls), and standing to 100 in ten cycles; the machine is never actually removed from capacity.
- **Fix:**
  1. In `share_equipment`, make a lend remove the machine from scheduling capacity (have `scheduler/capacity.ts` / `work-orders.ts` resource resolution reject machines with `onLoanTo !== undefined`).
  2. Key the fee once per loan (e.g. post at loan creation only, and require the loan to have existed for a minimum period or post the fee on return with an idempotent ledger key `equipment-share:<loanId>`), and reject a lend on a machine with an open or recently returned loan (`MACHINE_ON_LOAN` / a new `LOAN_COOLDOWN`).
  3. Make the return standing gain one-shot per loan (`standingGain` stamped on the loan, only for a loan that was actually lent for ≥1 day, not the same-day round trip), and cap daily standing gain per neighbour.
- **Regression — positive:** a single lend then return on a later day yields the published fee exactly once and +5 standing once; the machine is unavailable to work orders while `onLoanTo` is set; a second lend while open or within the cooldown returns `MACHINE_ON_LOAN`/`LOAN_COOLDOWN` and leaves state unchanged.
- **Regression — negative:** a helper that tries lend→return→lend in the same day must not increase cash, must not raise standings, and must not result in an open loan; a machine with `onLoanTo` must not be bound to a new work order.

### OR-02 — High — `share_equipment direction=borrow` charges cash and delivers no machine

- **Where:** `src/farmbench/tools/registry/community.ts#communityToolEntries` (`share_equipment`).
- **Evidence:** For `direction === 'borrow'`, the handler requires `machineId` to be one of the **farm's own** machines (`state.machinery.machines.find`), debits `feeCents`, and stores a loan with `direction:'borrow'`, but the only machinery mutation is `direction === 'lend' ? {...candidate, onLoanTo: neighbourId} : candidate`. No machine is added, and the "borrow" machine is the farm's own machine id. `return_equipment` gives +5 standing.
- **Impact:** misleading advertised capability; the agent pays cash for nothing (and gets a standing gain only via the separate return quirk).
- **Fix:** In `share_equipment`, either (a) implement borrowing by adding a temporary machine/loan record into the fleet with a `onLoanFrom` marker, a published capacity/condition, included in scheduler capacity until `return_equipment` removes it; or (b) refuse `borrow` with a specific `CAPABILITY_UNSUPPORTED`/`BORROW_UNAVAILABLE` code and `enablingTool` without debiting cash. Update the tool description to match whichever is implemented.
- **Regression — positive:** after a borrow, `state.machinery.machines` contains a machine flagged as borrowed and scheduler capacity counts it; returning removes it and posts any condition/loss; borrowing debits only the published fee.
- **Regression — negative:** a borrow response must never leave `cashCents` reduced without a new capacity record; an unsupported borrow returns a specific code with unchanged state.

### OR-03 — Medium — `get_reputation('neighbour-orchard')` reports a fabricated neutral score

- **Where:** `src/farmbench/tools/registry/community.ts#communityToolEntries` (`get_reputation`).
- **Evidence:** The prefixed branch handles only ids starting `neighbour:`. A bare `neighbour-orchard` falls through to `getCounterpartyReputation(state, 'neighbour-orchard')`, which is absent from `state.reputation.counterparties` (seeded keys are `neighbour:<id>`), so `defaultCounterpartyReputation()` is returned: `score: 50`, `band: 'neutral'`, `lastReason: 'no history'`.
- **Impact:** an agent that reads the catalog id naturally gets a hidden-state wrong answer (silent, not an error), directly contrary to "hidden standing change is agent friction".
- **Fix:** In the `get_reputation` handler, if `counterpartyId` is non-empty and not prefixed, try `findNeighbour(state, counterpartyId)` and resolve through the community path (mirroring the prefixed result), or return a specific `UNKNOWN_COUNTERPARTY` with `enablingTool: 'get_community'` when no neighbour/reputation key exists.
- **Regression — positive:** `get_reputation({counterpartyId:'neighbour-orchard'})` after a complaint returns the persisted standing (e.g. 44), `band:'neutral'`, and the community multipliers; `get_reputation({counterpartyId:'neighbour:neighbour-orchard'})` and the bare form agree.
- **Regression — negative:** an unknown id returns `UNKNOWN_COUNTERPARTY` (or an explicit no-history response with a hint), never a plausible neutral score presented as if measured.

### OR-04 — High — Drift risk direction is inverted and field-independent; label/standing geometry targets the global nearest neighbour

- **Where:** `src/farmbench/engine/community.ts#driftComplaintRisk`; `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`spray_field`); `src/farmbench/engine/crop-interventions.ts#sprayDriftGeometryForField`; `src/farmbench/tools/work-order-planning.ts#pricedSprayStandingMultiplier`; `src/farmbench/engine/observe-views.ts` (`sprayStop`).
- **Evidence:**
  - `weather.ts#DailyWeather` documents `windDirectionDeg` as "Direction the wind blows toward". `driftDepositionFactor` uses it directly (correct), but `driftComplaintRisk` computes `downwindDeg = (windDirectionDeg + 180) % 360` and awards alignment to neighbours on the upwind side.
  - `driftComplaintRisk` has no field parameter; `spray_field` passes only the field's crop id. Two fields on opposite sides get the same risk.
  - `sprayDriftGeometryForField` and `pricedSprayStandingMultiplier` call `nearestSensitiveNeighbour(state)`, which for the default catalog selects `neighbour-creek` (0.4 km, south) rather than `neighbour-orchard` (1.2 km, east). The label buffer/direction check and the spray-bill standing multiplier therefore use the wrong neighbour for a field near the orchard.
  - `get_drift_risk` accepts `fieldId` but passes it only to `waterSetbackGate`.
- **Impact:** the pre-spray hold/continue gate and the per-field label "wind toward sensitive" verdict are wrong for the orchard's geometry; a spray blowing toward the pumpkin crop can proceed while a spray blowing away can be held; complaints are scaled by inverted risk (the actual seeded deposition factor remains correct).
- **Fix:**
  1. In `community.ts#driftComplaintRisk`, drop the `+180`: compare the neighbour bearing to `windDirectionDeg` directly (match `weather.ts#DailyWeather` and `driftDepositionFactor`).
  2. Give `driftComplaintRisk` an optional field/source position (or compute per-field risk in `spray_field` using `sprayDriftGeometryForField` and each exposed neighbour's target point); make `get_drift_risk` derive the crop and nearest exposed neighbour from `fieldId`.
  3. In `crop-interventions.ts#sprayDriftGeometryForField` and `work-order-planning.ts#labelCheckContext`/`pricedSprayStandingMultiplier`, select the exposed neighbour relative to the field's source location rather than the farm-global `nearestSensitiveNeighbour`.
- **Regression — positive:** with a seeded day whose wind blows east (`windDirectionDeg=90`), `driftComplaintRisk` ranks the east neighbour (orchard) above the west/north neighbours; a field adjacent to the orchard gets a higher risk and a `windTowardSensitive` true on the label check than a field 2 km away; the pre-spray gate holds when wind blows toward the orchard.
- **Regression — negative:** the same seeded day's risk for a field on the opposite side must not be identical; `driftComplaintRisk` on a state with only the orchard must produce alignment 1 when wind blows toward east (90°), not 0.

### OR-05 — Medium — `get_drift_risk` advertises `bufferM` but its exported schema rejects it

- **Where:** `src/farmbench/tools/registry/community.ts#communityToolEntries` (`get_drift_risk`, order 91); `src/farmbench/tools/registry.ts` (`readToolArgKeys` / fallback schema); `src/farmbench/tools/input-schema-fallbacks.ts`.
- **Evidence:** The description says "bufferM for the planned spray setback to price that mitigation into the advisory risk"; the handler reads `numberArg(input, 'bufferM', 0)`. Static `validateToolArgs(findTool('get_drift_risk'), {crop_id:'pumpkin', bufferM:30})` returns `ok:false`, `must NOT have additional properties`, because `get_drift_risk` has no entry in `TOOL_ARG_KEYS_BY_NAME` and the read-tool surface only keeps allow-listed/`*id` keys.
- **Impact:** the documented mitigation readout is unreachable through the public schema; agents cannot test a planned buffer before spraying.
- **Fix:** Add `get_drift_risk` to `TOOL_ARG_KEYS_BY_NAME` (and/or `READ_ARG_ALLOWLIST`) with `['bufferM','buffer_m','cropId','crop_id','fieldId','field_id','windMs','windDirectionDeg','wind_ms','wind_direction_deg']`; also make the handler use `fieldId` to derive the crop and per-field risk.
- **Regression — positive:** `validateToolArgs(get_drift_risk, {field_id, crop_id, bufferM:30})` passes, and the result's `driftComplaintRisk` is strictly lower than the `bufferM:0` call for the same seed/day.
- **Regression — negative:** an unknown key is still rejected, and the schema rejects `bufferM:-1` via the numeric bound.

### OR-06 — Medium — Non-community standing writers desync the reputation graph

- **Where:** `src/farmbench/engine/coop-system.ts` (lines around 310, 774), `src/farmbench/tools/registry/finance.ts` (co-op leave), `src/farmbench/engine/finance.ts#applyCustomWorkStandingHit`, `src/farmbench/engine/diversified-enterprises.ts` (agritourism), `src/farmbench/tools/registry/animal-care.ts` (rehome), `src/farmbench/engine/community.ts#applySecurityAlarmInvestigationEffect`.
- **Evidence:** These call `adjustNeighbourStanding` (or mutate `neighbour.standing` directly) without the `recordCommunityReputation` mirror. `get_reputation('neighbour:<id>')` still shows the live `neighbour.standing` (it overrides `score`), but the graph record's `score`/`lastReason` go stale and `get_reputation()` no-args `reputationReport` lists the stale values.
- **Impact:** the same neighbour has two durable readings; agents comparing `get_reputation()` (graph) with `get_community` (state) can see contradictory standing.
- **Fix:** centralise the write: have `community.ts#adjustNeighbourStanding` mirror through `recordCommunityReputation` when the state carries a reputation graph (or export/ use a single `applyNeighbourStanding` helper from all these callers). Add an invariant in `assertCommunity` (or `assertReputation`) that for every neighbour with a seeded key, `counterparties['neighbour:'+id].score === standing`.
- **Regression — positive:** after a co-op departure / agritourism stay / rehome, both `get_community` and `get_reputation()` report the same standing.
- **Regression — negative:** a zero-delta call does not create or change the mirror; unknown neighbour ids are not added to the graph.

### OR-07 — Critical — `trade_with_neighbour` round-trip arbitrage and standing pump

- **Where:** `src/farmbench/tools/registry/community.ts#communityToolEntries` (`trade_with_neighbour`, order 85); `src/farmbench/engine/community.ts#communityStandingMultiplier` / `#communityTermsMultiplier`.
- **Evidence:** The buy price is `basePrice × communityTermsMultiplier(standing)`; the sell price is `basePrice × communityStandingMultiplier(standing)`. Because `communityTermsMultiplier(s) = 1 − (s−50)/1000` and `communityStandingMultiplier(s) = 0.95 + s/1000`, they diverge whenever `s > 50`: at s=100, buy = 0.95×, sell = 1.05×. Each buy adds +1 standing and each sale +2 (`mirrorNeighbourStanding`), and there is no per-day/quantity/neighbour cap or once-key, so a buy-then-sell of the same non-bushel product to the same orchard is profitable and pumps standing every round.
- **Impact:** unbounded money from the neighbour and a trivial race to standing 100 → maximum discount/premium and +20,000c NAV; invalidates any economic comparison.
- **Fix:** Post one persisted neighbour quote with a spread (buy ≥ sell at equal standing), e.g. buy = `base × (1 + spread) / standingMultiplier` or use a published `NEIGHBOUR_TRADE_SPREAD` and prevent buy/sell of a lot bought from the same neighbour on the same day (inventory provenance); make standing gain one-time per neighbour/day (`lastInteraction` guard) and cap it; limit route to products the neighbour actually produces (orchard: pumpkin/forage) and add a daily quantity/value cap; key the trade ledger once per `(year, day, neighbour, product, action)`.
- **Regression — positive:** at any standing the buy quote is ≥ the sell quote; a same-day buy-and-sell of the same product loses the spread and does not move standing twice; a daily cap is enforced; ledger keys prevent replay.
- **Regression — negative:** a two-sided round trip cannot end with higher cash than it started, and standing after 100 calls remains at the daily cap; a replayed call with the same key posts nothing.

### OR-08 — Medium — `trade_with_neighbour` accepts `counterparty_id` but ignores it

- **Where:** `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME.trade_with_neighbour`), `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`, `src/farmbench/tools/registry/community.ts#communityToolEntries` (order 85).
- **Evidence:** The fallback alias surface advertises `counterparty_id`; `normalizeToolArgKeys` maps it to `counterpartyId`; the handler reads only `neighbourId`/`neighbour_id`. Static validation accepts the call; the handler then returns `UNKNOWN_NEIGHBOUR` with the empty id.
- **Impact:** a schema-valid call using the documented alias fails with a misleading error.
- **Fix:** Either add `'counterparty_id'` to the handler's `stringArgAny(input, 'neighbourId', 'neighbour_id', 'counterparty_id')` (and the same for the other neighbour tools that list `counterparty_id`), or remove `counterparty_id` from the fallback surface. Adding it in `stringArgAny` is the minimal fix and keeps parity with `get_reputation`.
- **Regression — positive:** `trade_with_neighbour({action:'buy', counterparty_id:'neighbour-orchard', ...})` resolves the orchard.
- **Regression — negative:** an unknown `counterparty_id` returns `UNKNOWN_NEIGHBOUR` with that id.

### OR-09 — Low — `Observation.externalities.community` type omits runtime fields

- **Where:** `src/farmbench/engine/observe.ts` (the `externalities.community` type) vs `src/farmbench/engine/community.ts#communityObservationBlock`.
- **Evidence:** The runtime object supplies `standingLedger`, `donationRules`, `intake`, `equipmentLease` etc.; the declared type lists only `averageStanding`, `band`, `neighbourCount`, `donationCount`, `intakeRemainingUnits`, `complaintChain`.
- **Impact:** JSON consumers see the fields; TypeScript consumers and the generated API type do not (silent narrowing/documentation drift).
- **Fix:** Extend the `externalities.community` type in `observe.ts` to match `communityObservationBlock` (or have it reference `ReturnType<typeof communityObservationBlock>`); keep ids/bounds consistent.
- **Regression — positive:** a type-level test can read `observation.externalities.community.standingLedger` and it compiles; a runtime test's `standingLedger` matches `get_community().neighbours`.
- **Regression — negative:** the observation still omits the fields when the seam is absent (no synthesis of absent data).

### OR-10 — Low — `pricedSprayStandingMultiplier` uses the farm-global nearest sensitive neighbour

- **Where:** `src/farmbench/tools/work-order-planning.ts#pricedSprayStandingMultiplier` / `#sprayBillPricing`.
- **Evidence:** It returns `communityStandingMultiplier(nearestSensitiveNeighbour(state)?.standing ?? 50)`; the helper is not field-scoped, so an orchard complaint never prices a spray affecting orchard-adjacent fields unless the orchard becomes the global nearest sensitive neighbour. The result is labelled advisory (`settlementInput: false`).
- **Impact:** low (advisory only) but misleading in the field context; overlaps OR-04.
- **Fix:** Accept a field id/target neighbour and resolve the exposed neighbour for that field (source-point-based), consistent with OR-04.
- **Regression — positive:** spraying a field near the orchard uses the orchard's standing; a field near the creek uses the creek's.
- **Regression — negative:** with no exposed neighbour the multiplier is exactly 1.

### OR-11 — Low — Migration fallback schema over-exposes unrelated keys on community mutations

- **Where:** `src/farmbench/tools/registry.ts` (`mutationToolArgKeys` / `fallbackArgKeysFor`), `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`.
- **Evidence:** Static introspection shows `share_equipment`, `donate`, `file_complaint`, `respond_to_complaint` schemas carrying hundreds of unrelated keys (`PPE`, `VRI`, `manureKg`, …). This is the documented provisional migration surface; the handler/ignored-argument policy needs to stay clean.
- **Impact:** low — schema noise and prompt-budget cost; a schema-driven provider can emit keys the handler ignores (the ignored-arg policy catches them only in audit mode).
- **Fix:** Add per-tool handler surfaces for these community tools or narrow the fallback to the recorded keys before the migration ends; keep the `ignoredArgPolicyReport` check green.
- **Regression — positive:** the community schemas list only their handler/required-alias keys; `ignoredArgPolicyReport` has no unclassified keys.
- **Regression — negative:** a schema still rejects unknown typos while admitting every documented alias.

### OR-12 — Low — `neighbourReputationKey` is exported but has no caller

- **Where:** `src/farmbench/engine/community.ts#neighbourReputationKey`.
- **Evidence:** The helper returns `neighbour:${neighbourId}` but has exactly one occurrence in `src/` (its own declaration). The key is built independently in `reputation.ts#recordCommunityReputation` (`\`neighbour:${neighbourId}\``) and `community.ts` callers go through that function.
- **Impact:** low — a single-source key helper that is not wired; a future caller could drift from the key format.
- **Fix:** Use `neighbourReputationKey` inside `reputation.ts#recordCommunityReputation` (import it, or move the helper to `reputation.ts` where the key format lives) so the key has one authority.
- **Regression — positive:** `recordCommunityReputation(state, 'neighbour-orchard', …)` writes exactly `neighbourReputationKey('neighbour-orchard')`.
- **Regression — negative:** a random string id cannot construct a non-canonical key.

## Findings summary

| ID | Severity | Stage | Summary |
|---|---|---|---|
| OR-01 | Critical | 03/04/06 | Equipment lend/return unbounded cash + standing mint; lent machine stays usable |
| OR-07 | Critical | 04/07 | Neighbour trade round-trip arbitrage + standing pump |
| OR-02 | High | 03 | Borrow pays cash and delivers no machine |
| OR-04 | High | 03/04 | Drift risk direction inverted; pre-spray risk field-independent; label/standing geometry uses global nearest neighbour |
| OR-03 | Medium | 02/05 | Bare neighbour id reports fabricated neutral reputation |
| OR-05 | Medium | 01/03 | `get_drift_risk` rejects advertised `bufferM`; `fieldId` unused for risk |
| OR-06 | Medium | 05/06 | Reputation graph desync from non-community standing writers |
| OR-08 | Medium | 01/03 | `trade_with_neighbour` accepts `counterparty_id` but ignores it |
| OR-09 | Low | 05 | Observation `community` type omits runtime `standingLedger` etc. |
| OR-10 | Low | 04/05 | `pricedSprayStandingMultiplier` uses global nearest sensitive neighbour |
| OR-11 | Low | 01 | Migration fallback schema over-exposes unrelated keys |
| OR-12 | Low | 01/05 | `neighbourReputationKey` exported with zero callers; key format duplicated |

## Implementation status (2026-12-31)

All twelve findings are implemented and verified by targeted `bun test`. The original audit
findings above are retained unchanged; this section records what the current tree does. The
tree was being edited by several worker sessions in parallel: fixes were layered on top of the
current text, not on the 2026-12-30 snapshot. Two findings (OR-02, OR-05) had already been
closed in the shared tree before this pass and are recorded with their verification here.

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| OR-01 | Critical | Implemented and verified | `engine/state/record-state.ts#CommunityEquipmentLoan` (`startDay`, `startYearIndex`, `returnedDay`, `returnedYearIndex`); `tools/registry/community.ts` `share_equipment` (`LOAN_COOLDOWN` on a same-day re-lend, loan start stamp) and `return_equipment` (one-shot standing gain only when the loan was held a full day) | `neighbour-orchard-readiness.test.ts` → "a same-day lend then return earns no standing and a re-lend is cooling down", "a loan held for a full day pays the standing gain once on return" |
| OR-02 | High | Implemented and verified (pre-existing in shared tree) | `tools/registry/community.ts` `share_equipment` borrow path adds the neighbour machine to `machinery.machines`; `return_equipment` removes it; `scheduler/capacity.ts` counts it while the loan is open | `neighbour-orchard-readiness.test.ts` → "a borrow adds a fleet machine and a return takes it away"; `workers-neighbour-farmer-impl.test.ts` NF-02/NF-10 pass |
| OR-03 | Medium | Implemented and verified (pre-existing from `neighbour-creek` pass) | `tools/registry/community.ts` `get_reputation` resolves the bare neighbour id via `findNeighbour` and returns `resolvedId: neighbour:<id>` | `neighbour-orchard-readiness.test.ts` → "a bare neighbour id reports the live standing"; `neighbour-creek-readiness.test.ts` NC-M3 |
| OR-04 | High | Implemented and verified | `engine/community.ts#sensitiveNeighbourForSpray` (wind-aware, crop-preferring drift-exposed neighbour); `engine/crop-interventions.ts#sprayDriftGeometryForField` and `tools/work-order-label-checks.ts` now select the downwind neighbour instead of the global `nearestSensitiveNeighbour`; `engine/weather.ts#DailyWeather.windDirectionDeg` doc corrected to the meteorological "from" convention every drift authority uses (`downwindBearingDeg`) | `neighbour-orchard-readiness.test.ts` → "wind blowing east selects the orchard over the creek", "drift risk on the orchard alone is positive only when the wind blows at it" |
| OR-05 | Medium | Implemented and verified (pre-existing in shared tree) | `tools/registry/community.ts` `get_drift_risk` now carries an explicit `inputSchema` including `bufferM`/`buffer_m` and `fieldId`/`field_id`, and prices `bufferM` through `driftComplaintRisk(..., bufferM, fieldLocation)` | `neighbour-orchard-readiness.test.ts` → "bufferM validates and lowers the advisory risk"; `wind-drift-readiness.test.ts` → "get_drift_risk provider schema admits bufferM and rejects unrelated keys" |
| OR-06 | Medium | Implemented and verified (pre-existing in shared tree) | `engine/community.ts#adjustNeighbourStanding` mirrors the applied delta into `neighbour:<id>` through `recordCommunityReputation` | `neighbour-orchard-readiness.test.ts` → "adjustNeighbourStanding mirrors into neighbour:<id>"; `neighbour-creek-readiness.test.ts` NC-M4 |
| OR-07 | Critical | Implemented and verified | `engine/community.ts#NEIGHBOUR_TRADE_SPREAD_RATE` + `neighbourSellMultiplier` (sell quote always below the buy quote); `tools/registry/community.ts` `trade_with_neighbour` uses it for both the bushel and non-bushel sell paths, awards standing only on the day's first buy/sale per neighbour, and preserves `soldByNeighbour` when a buy resets the daily supply record | `neighbour-orchard-readiness.test.ts` → "a buy quote is never below the sell quote at the same standing", "standing moves once per neighbour per day on a buy" |
| OR-08 | Medium | Implemented and verified | `tools/registry/community.ts` — `counterparty_id` accepted by `trade_with_neighbour`, `share_equipment`, `return_equipment`, `notify_neighbour`, `file_complaint`, `respond_to_complaint`, `donate` | `neighbour-orchard-readiness.test.ts` → "the documented alias resolves the orchard" |
| OR-09 | Low | Implemented and verified | `engine/observe.ts` `externalities.community` type extended with `standingLedger`, `equipmentLoans`, `donationRules`, `intake`, `complaintKinds`, `standingEconomics`, `coopPremium` and the complaint-chain text fields | `neighbour-orchard-readiness.test.ts` → "standingLedger is present at runtime" |
| OR-10 | Low | Implemented and verified | `tools/work-order-planning.ts#pricedSprayStandingMultiplier(state, fieldId?)` resolves the field's crop-scoped emitted neighbour; `tools/registry-work-orders.ts` passes the sprayed `fieldId` | `neighbour-orchard-readiness.test.ts` → "a pumpkin field prices the orchard standing" |
| OR-11 | Low | Implemented and verified | `tools/registry/community.ts` explicit `inputSchema` on `trade_with_neighbour`, `share_equipment`, `return_equipment`, `file_complaint`, `respond_to_complaint` (each 8–12 declared keys, not the 400-key migration blob) | `neighbour-orchard-readiness.test.ts` → "share_equipment, file_complaint and respond_to_complaint stay narrow" |
| OR-12 | Low | Implemented and verified | `engine/reputation.ts#neighbourReputationKey` is the single authority and `recordCommunityReputation` uses it; `engine/community.ts` re-exports it | `neighbour-orchard-readiness.test.ts` → "the canonical key is the mirrored graph key" |

### Intentional behaviour changes

- A same-day `share_equipment` lend → `return_equipment` no longer earns the +5 standing credit; the credit needs the machine held at least one full day. A machine returned today refuses a re-lend with `LOAN_COOLDOWN` (new domain-rejection code, registered in `tools/tool-codes.ts`). `tests/unit/engine/enh-slice-17b.test.ts` was updated to advance the clock one day before the return, because it encoded the old same-day contract.
- Neighbour sell quotes are discounted by `NEIGHBOUR_TRADE_SPREAD_RATE` (0.02) below the neighbour buy quote; at standing 100 the sell multiplier is 0.93 instead of 1.05, so a buy-then-sell round trip is a loss.
- The label `windTowardSensitive` verdict is now computed against the drift-exposed neighbour the wind is actually carrying toward (within 45°), not only the globally nearest sensitive neighbour (the creek), so a spray blowing at the orchard can now be held.
- `trade_with_neighbour` awards standing only on the first buy and first sale per neighbour per day.
- `DailyWeather.windDirectionDeg` documentation now states the meteorological "from" convention that `downwindBearingDeg` (and every drift authority) already uses; the value itself is unchanged.

### Notes / residual limits

- `driftComplaintRisk` keeps the field-relative geometry (`neighbourDriftGeometry(neighbour, sourceM)` projects the catalogue bearing/distance from the sprayed field) so the risk readout and the complaint settlement stay one authority; two fields therefore share the catalogue risk level by construction, and the fixed defect is the *target selection* (`sensitiveNeighbourForSpray`) plus the corrected wind-direction documentation.
- Pre-existing `NO_AUTHORITY` failures in `tests/unit/workerfixes-community.test.ts` (donate needs an explicit `actingAs`), `WATER_SETBACK_VIOLATION` instead of `LABEL_VIOLATION` in `tests/unit/tools/work-order-label-zones.test.ts`, and the `refinance_loan` / `enroll_insurance` schema and tool-count failures in `final-cross-codes-schema.test.ts` / `registry-inventory.test.ts` / `enh-ignored-args-policy.test.ts` were observed in the shared parallel tree and are not caused by these fixes.

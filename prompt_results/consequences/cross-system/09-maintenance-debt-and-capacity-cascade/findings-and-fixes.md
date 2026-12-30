# Findings and fixes

Source-derived audit of the current tree at commit `412ab859d65ce51726a7d079937577f6f7ede4d6` (2026-12-28) for `prompts/consequences/cross-system/09-maintenance-debt-and-capacity-cascade.md`. Evidence class is `source-verified` for every finding: no runtime probe, test, lint, typecheck or `lat check` was run.

## Resolved since prior audit

The prior report in this folder (`README.md` / `verification.md` / `gate-*.md` before this pass) contained only an anchor-resolution table and **no behavioural finding**, so there is no old behavioural finding to mark resolved. Its anchor table still resolves in the current tree; the report's overall "Not verifiable" verdict is superseded by this source-derived behavioural audit.

Adjacent prior reports carried two structural findings that remain open, not resolved:

- **`prompt_results/agent-readiness-v6/maintenance-shop-farmer` F-01 / F-02** — `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` and `#applyMachineLayUp` are still module-private (`function ...`, not `export function`). They are live internal callers and have no behavioural defect for this prompt, so they are tracked here as still-open visibility gaps only.

No files in `prior/` or `probes/` exist in this folder and none were touched.

---

## F1 — High: Time-weighted deferred-upkeep accrual re-posts nightly and escapes the 53-week cap

**File / symbol:** `src/farmbench/engine/upkeep.ts#postUpkeepTimeWeightedAccrual`, `#upkeepTimeWeightedDebtPoints`, `#deferredDebtPoints`; caller `src/farmbench/engine/finance/obligations-night.ts#upkeepReserveNight` (line ~692), called from `src/farmbench/engine/finance-system.ts#createFinanceSystem`.

**Caller chain:** `createFinanceSystem` (night) → `upkeepReserveNight` → `applyUpkeepDeferredAccrual` (tick-keyed, capped) then `postUpkeepTimeWeightedAccrual` (unkeyed, uncapped).

**Persisted before → after:** `state.upkeep.items` unchanged; `programsState.funds` receives no time-weighted marker; the ledger gains a `repairs` debit / `cash` credit of `round((weighted - base) * 100 / 7)` on every Night. For an item deferred on day 1 with 10 debt points, on days 9–15 `weighted = 20`, `base = 10`, `incremental = 10`, and the helper posts `143c` on each of those seven nights (≈7× the intended weekly top-up); on days 16–22 it posts `286c` nightly, and so on. There is no per-tick or annual bound.

**Ledger / NAV effect:** unbounded relative to the published cap; reduces `finance.cashCents` and debits `repairs` every night; `accrualCentsYtd` in `v6.upkeep` counts only `applyUpkeepDeferredAccrual`'s total key, so the over-posting is invisible in the observation. `assertLedgerBalanced` still passes; the ledger is balanced but over-charged.

**Evidence class:** source-verified (`upkeep.ts:354-433`; `obligations-night.ts:687-692`; `tests/unit/engine/upkeep.test.ts` calls the helper once on an aged state and does not test consecutive nights).

**Exact fix:** persist a high-water marker (e.g. `programsState.funds['upkeep_time_weighted_<year>']` or reuse `upkeepDeferredAccrualTotalKey`) and post only `max(0, incrementalCents - alreadyPostedThisYear)` through `postOnceKeyedLedgerEntry` (once-key `upkeep:tw:<year>:<day>:<phase>`); clamp the cumulative to `upkeepDeferredAccrualAnnualCapCents` (or a published cap of its own); include the posted amount in `v6.upkeep.accrualCentsYtd`.

**Positive regression:** seed a deferred 10-point item on day 1; advance seven consecutive Nights from day 9; assert exactly one `repairs`/`cash` posting per Night equal to the delta and that the year total never exceeds the annual cap. **Negative regression:** re-enter the same `(year, day, phase)` twice; assert the ledger is byte-identical (no second posting), and after the cap is reached assert no further debit while the marker remains.

---

## F2 — High: `defer_upkeep` / `complete_upkeep` trust caller-supplied debt, hours and cost

**File / symbol:** `src/farmbench/tools/registry/finance.ts#defer_upkeep` (order 25) and `#complete_upkeep` (order 26.25); `src/farmbench/engine/upkeep.ts#upkeepDebtByCategory`, `#upkeepTimeWeightedDebtPoints`.

**Caller chain:** `defer_upkeep` writes `state.upkeep.items` directly from caller fields; the Night pass and `machineryNeglectUpliftWithLedger` read those points; `complete_upkeep` clears the item and posts `labor` = `hours * hourlyWageCents` and `repairs` = `materialsCostCents`.

**Persisted before → after:** a caller can create an item with arbitrary `debtPoints` (any finite non-negative number, not required integer), `hours` and `materialsCostCents`; this sets both `machineBreakdownProbability`'s neglect uplift and `upkeepDeferredAccrualAnnualCapCents`. A zero-cost item (`hours: 0`, `materialsCostCents: 0`) can carry arbitrary debt points and be cleared by `complete_upkeep` for `0c`.

**Ledger / NAV effect:** the accrual cap scales with the caller's number (not state-derived), and the clearing cost is caller-defined; the engine posts a balanced entry of that caller amount. No direct cash mint (cash cannot go negative into a credit to the player), but the debt and its economic consequence are not state-derived.

**Evidence class:** source-verified (`token` schema keys `debtPoints`, `hours`, `materialsCostCents` in `input-schema-fallbacks.json`; handler validates finiteness only).

**Exact fix:** derive `debtPoints`, `hours` and `materialsCostCents` from a catalog/state task definition (item kind + target asset/task id), reject unknown `itemId`/kind, require `Number.isSafeInteger(debtPoints)` with a published per-category ceiling, and price `complete_upkeep` from the same state-derived definition plus the live wage authority rather than the stored caller cost. Publish a read-only `get_upkeep` quote for any new item.

**Positive regression:** `defer_upkeep` on a declared machinery item uses the published catalog points and hours and `complete_upkeep` debits exactly the state-derived cost once. **Negative regression:** supplying `debtPoints: 1000000` or `materialsCostCents: 0`/`hours: 0` for a real item is rejected (`VALIDATION_ERROR`) or normalised to the catalog values; replaying `complete_upkeep` returns `ALREADY_SETTLED` with no second ledger entry.

---

## F3 — Medium: `deferredFromDay` has no crop-year index, so the time-weighted debt clock resets on rollover

**File / symbol:** `src/farmbench/engine/upkeep.ts#UpkeepItem`, `#deferUpkeepItem`, `#upkeepTimeWeightedDebtPoints`; `src/farmbench/engine/state/invariants-extra.ts#assertUpkeepLedgerState`.

**Caller chain:** `defer_upkeep` / `deferUpkeepItem` stamps `deferredFromDay = state.clock.day`; `postUpkeepTimeWeightedAccrual` computes `max(0, clock.day - deferredFromDay)` each Night.

**Persisted before → after:** at year 0 day 360 an item deferred on day 10 has `deferredFromDay = 10`; at year 1 day 1 the difference is `1 - 10 = -9` clamped to `0`, so `upkeepTimeWeightedDebtPoints` returns the base points (incremental 0) until year-1 day 11. The item's flat accrual (`applyUpkeepDeferredAccrual`) keeps posting, but the time-weighted component silently restarts.

**Ledger / NAV effect:** under-accrual across the year boundary relative to the published time-weighted promise; the debt points themselves stay.

**Evidence class:** source-verified (`upkeep.ts:144`, `#deferUpkeepItem`, `#upkeepTimeWeightedDebtPoints`; invariant validates `deferredFromDay` in 1..365 only).

**Exact fix:** add an optional `deferredFromYearIndex` (validated in the invariant) or store an absolute `deferredFromOrdinal = yearIndex * 365 + day`; compute `nowOrdinal - deferredFromOrdinal` in `upkeepTimeWeightedDebtPoints` and keep a fallback for legacy items.

**Positive regression:** defer on year-0 day 360, advance to year-1 day 6; assert the incremental debt is one week of accrual (not 0). **Negative regression:** a done item or an item still inside its due window accrues nothing; a legacy item without a year field keeps the old same-year math.

---

## F4 — Medium: `v6.upkeep` misreads `UpkeepItem` and reports zero deferred items / zero debt proxy

**File / symbol:** `src/farmbench/engine/observe.ts#v6ObservationViews` (upkeep block, lines ~298-323), local `V6UpkeepRow` (line ~226).

**Caller chain:** `buildObservation` → `v6ObservationViews` → `upkeep` in `v6`; the cast `as unknown as readonly V6UpkeepRow[]` hides the type mismatch.

**Persisted before → after:** no mutation; the observation projection is wrong. `UpkeepItem` carries `status: 'due'|'deferred'|'done'`, `materialsCostCents`, but `V6UpkeepRow` expects `deferred?: boolean`, `dueCents?`, `costCents?`. Consequences: `dueCount = count(item.deferred !== true)` = itemCount (always), `deferredCount = 0`, `debtProxyCents = 0` for every live ledger; `deferredItems` and `debtPoints` are correct because they use `status` and `debtPoints` directly.

**Ledger / NAV effect:** none directly; it misleads an agent about how many deferred obligations exist and how much material cost is tied up.

**Evidence class:** source-verified (`observe.ts:226-240`, `298-323`; `upkeep.ts:132-145`).

**Exact fix:** map explicitly from `UpkeepItem` (`deferred: item.status === 'deferred'`, `costCents: item.materialsCostCents`) and delete the `as unknown as` cast so TypeScript enforces the shape.

**Positive regression:** three upkeep rows (2 deferred, 1 done) yield `deferredCount: 2`, `dueCount: 1`, `debtProxyCents` = sum of `materialsCostCents`. **Negative regression:** an empty upkeep seam yields all zeros with no throw; a done row never contributes to `debtPoints` or `debtProxyCents`.

---

## F5 — Medium: `UPKEEP_DEBT_ACCRUAL` and `MAINTENANCE_DEFERRED` notices carry no enabling tool

**File / symbol:** `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual`; `src/farmbench/engine/upkeep.ts#postUpkeepTimeWeightedAccrual`; `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`; `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`.

**Caller chain:** the notices are written by those Night writers and normalized by `observe-alerts.ts#noticeEnablingTool`; `noticeEnablingTool` uses the notice's own `enablingTool` field first and otherwise looks up `NOTICE_TOOL_BY_CODE[code]`. Neither code has a map entry and the objects carry no field.

**Persisted before → after:** notices persist in `state.notices` with `code` and message but no `enablingTool`; a text-only agent cannot action them directly (`UPKEEP_DEBT_ACCRUAL` should point at `get_upkeep`/`complete_upkeep`, `MAINTENANCE_DEFERRED` at `schedule_maintenance` or `manage_shop`).

**Ledger / NAV effect:** none; discoverability gap on a real money/debt consequence.

**Evidence class:** source-verified (`NOTICE_TOOL_BY_CODE` scan; `enablingTool` absent in both writers).

**Exact fix:** add `UPKEEP_DEBT_ACCRUAL: 'get_upkeep'` (or `complete_upkeep` when the debt is actionable) and `MAINTENANCE_DEFERRED: 'schedule_maintenance'` (and `MAINTENANCE_COMPLETED: 'get_machinery_status'`) to `NOTICE_TOOL_BY_CODE`, or set `enablingTool` on each emitted notice. Keep the enabled tool valid against `validateRegisteredToolReference`.

**Positive regression:** run a deferred-upkeep Night and a short-cash service Night; assert the resulting notices carry the registered enabling tools and that `get_upkeep`/`schedule_maintenance` are visible from the tool registry. **Negative regression:** a notice for an unrelated code stays without attachment; re-normalization is idempotent.

---

## F6 — Medium: Shop repair downtime is cleared before the shop job completes; missing-parts shop jobs cannot open

**File / symbol:** `src/farmbench/engine/shop.ts#openRepairJob`, `#completeRepairJob`; `src/farmbench/engine/machinery-system.ts#completeReadyRepairs`.

**Caller chain:** `manage_shop action=open` sets `outOfService=true` and `readyTick = ticks + days*4`; `createMachinerySystem` → `completeReadyRepairs` clears `outOfService` when `readyTick <= clock.ticks` without consulting `extendedSystems.shop.jobs`; `completeRepairJob` applies the +20 heal and (for service jobs) resets service clocks only when called later.

**Persisted before → after:** after the `readyTick` elapses the machine is dispatchable (and its capacity slot returns) while `shop.jobs[jobId].complete` is still `false`. A later `manage_shop action=complete` then raises condition by 20 while the machine may be bound to an active order. Separately, `openRepairJob` returns `INSUFFICIENT_INVENTORY` when `onHandParts(partId) < 1`, so a "repair job with ordered/missing parts" state cannot exist (in `openRepairJob`, `partsInStock` is always `true` and `repairPartsDelayDays` contributes 0).

**Ledger / NAV effect:** the quote is paid at open and there is no second charge, so no double-charge; but the downtime gate is weaker than modelled and the promised shop parts delay is unreachable.

**Evidence class:** source-verified (`shop.ts:308-433`, `434-479`; `machinery-system.ts#completeReadyRepairs`).

**Exact fix:** in `completeReadyRepairs`, leave a machine with an open matching `shop.jobs` record (`workshopJobId`) out of service until `completeRepairJob` stamps `complete`; make `completeRepairJob` the direct completion path for shop jobs and clear `outOfService`/`readyTick` there. If a waiting-for-parts state is intended, let `openRepairJob` accept a part line not yet arrived and set `readyDay` from `arrive + repairDowntimeDays`, or document that parts must be stocked first and delete the unused `partsInStock=false` branch in the shop path.

**Positive regression:** open a shop job with a stocked part and a 2-day downtime; assert the machine stays out of capacity until `manage_shop action=complete` at or after `readyDay`, and heals +20 once. **Negative regression:** calling `complete` twice returns `ALREADY_CONTAINED` with no second heal; opening with a missing part returns `INSUFFICIENT_INVENTORY` and leaves machine/work-order state unchanged.

---

## F7 — Medium: Deferred-upkeep "valuation haircut" is advisory only

**File / symbol:** `src/farmbench/engine/upkeep.ts#assetDebtHaircutPct`, `ASSET_DEBT_HAIRCUT_PER_DEBT_POINT`; `src/farmbench/engine/observe.ts#v6ObservationViews`.

**Caller chain:** only `observe.ts` publishes `assetHaircutPct`; neither `scoring.ts#computeNav`, `machinery.ts#machineSaleQuoteCents`, `#realisticResaleValueCents`, nor `scoring.ts` reads it.

**Persisted before → after:** debt points persist and drive breakdown uplift, but resale/NAV is unchanged by deferred debt. The observation publishes a non-zero `assetHaircutPct` with no settlement effect (prompt requires reporting advisory-only projections with no posting caller).

**Ledger / NAV effect:** none from the haircut; only accrual cash postings and the hazard uplift exist.

**Evidence class:** source-verified (single occurrence of `assetDebtHaircutPct` outside its declaration and re-exports is `observe.ts`).

**Exact fix:** either apply the haircut inside `realisticResaleValueCents`/`computeNav` from persisted `state.upkeep` debt (a state-derived factor, bounded at 30%), or relabel the observation field as advisory-only and remove the implication that debt reduces valuation; in either case keep a single authority.

**Positive regression:** with 100 machinery debt points and no other change, a repair/sale quote and NAV machinery bucket are reduced by the published factor exactly once and both agree. **Negative regression:** zero debt points leave valuation byte-identical; a debt point drop below the cap restores value only once.

---

## F8 — Low: Shop job quote and dealer/yard repair quote use different bases

**File / symbol:** `src/farmbench/engine/shop.ts#openRepairJob` (line ~354) uses `repairQuoteCents(fullConditionValueCents(machine), appliedGain, express)`, while `src/farmbench/engine/machinery.ts#machineRepairQuote` uses `dealerRepairQuoteCents(machine, ...)` on `realisticResaleValueCents`.

**Caller chain:** `manage_shop action=open` vs `repair_machine`.

**Persisted before → after:** the shop job charges `repairQuoteCents` on the full-condition basis (no hours/age depreciation, no 0.25 haircut); the dealer/yard tool charges on the current-resale basis. A machine at condition 60/high hours therefore pays materially more for the same +20 gain in the shop than via `repair_machine`.

**Ledger / NAV effect:** higher `repairs` debit for shop jobs; NAV uplift `repairValueGainCents` is still computed on the haircut basis, so `netNavCents` is more negative for shop jobs.

**Evidence class:** source-verified.

**Exact fix:** route `openRepairJob`'s quote through `machineRepairQuote({ machine, conditionGain: appliedGain, express, partsInStock: true, peakSeason, vendor: 'yard' })` (or `dealerRepairQuoteCents`) so every repair outlet prices from one basis.

**Positive regression:** the shop quote equals `machineRepairQuote(vendor:'yard').totalCents` for the same machine and gain; `repairNetNavCents` matches. **Negative regression:** a leased/full-condition/short-cash case is refused before any quote changes state or posts.

---

## F9 — Low: Documentation drift in `implementFoulingPct` and `airDebtHaircut` claims

**File / symbol:** `src/farmbench/engine/machinery.ts#implementFoulingPct` header comment ("a never-cleaned implement is fouled") vs body (`return 0` when no cleanout baseline, "a new (or legacy) implement is clean, not permanently fouled").

**Caller chain:** `machinery-system.ts` uses `implementFoulingPct` for Night wear uplift; the header and body disagree only in prose.

**Persisted before → after:** none (code behaviour matches the later "starts clean" note; the first sentence is stale).

**Ledger / NAV effect:** none.

**Evidence class:** source-verified.

**Exact fix:** update the header sentence to state that a never-cleaned implement starts clean (fouling accrues from the first recorded cleanout), or if the intended rule is that a never-cleaned implement is fouled, change the body and add a baseline stamp at acquisition.

**Positive regression:** a new implement with no cleanout stamp has fouling 0 and `foulingWearUpliftPct` 0; a cleaned implement ages to 1 over 30 days. **Negative regression:** legacy item with no cleanout never refuses `clean_implement` or raises wear.

---

## F10 — Low (still open from prior maintenance report): odometer/lay-up helpers remain private

**File / symbol:** `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` (line 2518), `#applyMachineLayUp` (line 2599).

**Caller chain:** both are called inside `createMachinerySystem`; neither is exported.

**Persisted before → after:** none; they are live internal callers.

**Ledger / NAV effect:** none.

**Evidence class:** source-verified (previous adjacent report F-01/F-02 remain open).

**Exact fix:** export them if external callers/tests need them, or update the prior report's anchor expectation; no behavioural change required.

**Positive regression:** a working machine accumulates `odometerKm` on any phase tick; a laid-up machine is excluded from `capacityResourcesForState` for that crop year. **Negative regression:** a non-working machine's odometer is unchanged; `machineLaidUpForYear` is false for the following year.

---

## Classification summary

| Id | Severity | Area | Verdict |
|---|---|---|---|
| F1 | High | deferred-upkeep accrual (settlement durability) | open |
| F2 | High | deferred-upkeep caller authority / trust boundary | open |
| F3 | Medium | year-boundary debt persistence | open |
| F4 | Medium | observation projection | open |
| F5 | Medium | notice enabling tools | open |
| F6 | Medium | shop repair downtime / parts gate | open |
| F7 | Medium | debt haircut advisory-only | open |
| F8 | Low | shop vs dealer quote basis | open |
| F9 | Low | doc drift | open |
| F10 | Low | prior export gap | still open (no behavioural effect) |

Overall: **Partially functional**. The core chain and its valuation/refusal/settlement paths are implemented and state-derived; the deferred-upkeep accrual and observation layers fail the prompt's once-only/bounded and disclosure requirements.

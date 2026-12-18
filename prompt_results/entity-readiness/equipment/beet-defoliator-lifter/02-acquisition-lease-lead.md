# Stage 2 — Acquisition: cash, lease, 42-day lead and used condition

**Stage verdict: Fully functional.** Evidence: source-verified (+ committed-artifact for prices/lead/window).

## Requirement → implementation trace

| Requirement | Source authority | Evidence |
|---|---|---|
| `buy_machine` debits 8,500,000¢ once | `tools/registry/machinery.ts#buy_machine`: `costCents` from catalog, `applyEffects` posts `{equipment debit, cash credit}` once (1250–1267), `buyMachine(..., {cashAlreadyPosted:true})` (1268) → `engine/equipment-acquisition.ts#buyMachine` adds one fleet record and never touches cash again | source-verified |
| 42-day lead applied | `equipmentLeadTimeDays(equipment)` reads `lead_time_days: 42`; stamps `leadTimeDays`, `orderedYearIndex/Day`, `availableYearIndex/Day` (1229–1237); `machineDelivered` gates binding | source-verified + committed-artifact |
| Unique asset; caller ID ignored | `nextMachineId(state)` (906); caller `machineId` echoed in `ignoredArgs`, `DUPLICATE_MACHINE`/`DUPLICATE_EQUIPMENT` guards (959–969); order idempotency via `equipmentOrderKey`/marker (916–957) | source-verified |
| Lease charges 191,250¢ through ledger | `#lease_machine`: `leaseMachineCostCents(baseMonthly, 1)` (1742) → `engine/equipment-acquisition.ts#leaseMachineCostCents = months × monthly`; month 1 `{rent debit, cash credit}` (1814–1831), months 2–12 scheduled (1835–1852); total quoted via `leaseMachineCostCents(...,12)` (1923) | source-verified |
| Used condition 58 / 2,000 h lowers price, rate, raises hazard | `buy_machine` mints `condition: USED_MACHINE_CONDITION = 58`, `engineHours: 2000` (1169–1171); `machineWorkRateFactor(58) = 0.8 + (18/30)*0.1 = 0.86`; `breakdownHazard(used, hours) = 0.01 + 0.15*0.42*min(1,h/10)` > new | source-verified arithmetic |
| Order too late for lifting window refused specifically | `#liftingWindowRefusal` → `OUTSIDE_LIFTING_WINDOW` with `availableDay`, `window`, `enablingTool:'end_day'`; called in both buy (986–998) and lease (1781–1793). Sugar-beet window Sep 20–Nov 15 (run days 263–319); day-277 order → arrival 319 admitted, later refused | source-verified + committed-artifact |
| Cash/asset/liability balance | Postings are balanced double entries; `assertStateInvariants` runs on post-invoke state in `runner/dispatcher.ts:1620` | source-verified |
| Financing path | `dealerFinancingTerms`, `issueTermLoan`, `LOAN_LIMIT_EXCEEDED`, `DUPLICATE_FINANCING`, covenant capex — shared underwriting authority | source-verified |

## Complete loop trace

Exposed: `buy_machine` (order 44, phase `M/A/E`) and `lease_machine` (order 68) both provider-visible with fallback schemas admitting `used`, `options/optionIds/option_ids`, `recommendationId` (`input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`); `recommendation_id` normalized (`registry-types.ts:313`). ✅ Reachable: tier gate `machineTierAllowedFor` requires T3 qualification or `equipment_training` worker (`equipment-acquisition.ts:33–45`); insufficient cash returns `INSUFFICIENT_CASH` with `enablingTool:'borrow_operating_line'`; no output shown before cash check. ✅ Executed: handler → `applyEffects` → `buyMachine`/lease machine mint → order marker. ✅ Effective: cash debited once; asset/lease created; NAV/ledger move (NAV nuance → Finding BEET-AUD-03, stage 11). ✅ Observable: `get_machinery_status` exposes `delivered`, `availableDay`, `queuePosition`, `purchasePriceCents`, `leadTimeDays`; specific codes for every guard. ✅ Settled: invariant-checked post-invoke. ✅ Repeatable: idempotent order markers prevent double purchase on the same day. ✅

## Evidence matrix

| Symbol | What it proves | Class |
|---|---|---|
| `equipment.json:905–907,914` | price triplet + lead 42 | committed-artifact |
| `machinery.ts#buy_machine` (837–1311) | debit, used mint, lead, guards, idempotency | source-verified |
| `machinery.ts#lease_machine` (1687–1942) | 12×191,250¢ ledger path, guards | source-verified |
| `machinery.ts#liftingWindowRefusal` (182–217) | OUTSIDE_LIFTING_WINDOW at buy+lease | source-verified |
| `equipment-acquisition.ts#buyMachine/#leaseMachineCostCents/#machineTierAllowedFor` | asset add, lease math, tier gate | source-verified |
| `sugar_beet.json#harvest.window` | window days 263–319 | committed-artifact |

## Findings

- **BEET-AUD-06 (Low)** — the refusal compares an absolute ordinal (`dayOrdinal(yearIndex, day) + lead`) with a within-year window end; correct for the one-year horizon but latent for multi-year continuation. See `findings-and-fixes.md`.
- **BEET-AUD-03 (Medium, economic)** — the used mint immediately marks the asset far below its purchase price; traced fully in stage 11.

## Resolved since prior audit

COMMON-06 (`recommendationId` absent from the closed buy schema) is resolved via the fallback table + normalization. The lifting-window refusal (prompt note) is verified live at both paths. F-EQ-02 odometer is unrelated here but resolved elsewhere.

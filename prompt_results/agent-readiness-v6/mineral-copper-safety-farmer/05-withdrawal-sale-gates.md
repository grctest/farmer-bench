# Stage 5 — Withdrawal and sale gates

**Gate result:** Exposed ✓ / Reachable ✓ / Executed ✓ / Effective ✓ / Observable ~ / Settled ✓ / Repeatable ✗ — **partially functional** (MC-02, Medium). The gate itself is authoritative and every outlet calls it, but the 100-head attribution cap changes the code/outcome by detail tier and the documented group withdrawal is not backed by state in individual detail. **source-verified**; no runtime probe.

## Full trace

| Field | Detail |
|---|---|
| Public tool / action | `manage_livestock action=inspect/sell`, `cull_livestock`, `manage_livestock` depth sell/auction/processor paths, `sell_product`, `send_to_processing`, `manage_livestock action=minerals` (copper consequence). No separate release tool: withdrawal lapses by tick. |
| Exact schema | `manage_livestock` accepts `animalIds`/`animal_ids`, `herd_id`, `head`, `all`, `productId`; the sale helpers pass `animalIds` through `parseAnimalScope` (`registry-livestock.ts` 2642-2662) and `animal-care.ts` 1283-1290. `livestockSaleGate` input: `{herd, ordinal, currentTick, animalIds?, allowImmatureLiveSale?}` (`livestock-sale-gate.ts` 471-475). |
| Registration / availability | Gate plus outlets all registered: `registry-livestock.ts#liveHeadSaleGateBlock` (line 2648), `registry-livestock-sales.ts` lines 419/1392, `animal-care.ts` 1283, `registry-livestock-depth.ts` 285/528, `markets.ts#send_to_processing` 1533. Every live-animal and livestock-product outlet funnels through `livestockSaleGate` — 7 callers found, one authority. |
| Handler | `livestockSaleGate` (`livestock-sale-gate.ts` 471-755) checks in fixed order: clinical sickness → standstill → quarantine (incl. material-vector episode) → control zone → withdrawal → deadstock → certificate → maturity. Refusals return `allowed:false`, a stable `LIVESTOCK_SALE_GATE_CODES` code, a resolvable `enablingTool` from `livestockSaleEnablingTool` (124-137), and `gate.state` unchanged except for a deterministic evasion fine that is keyed once. `blockedIds`, `withdrawalTicksRemaining`, `blockingTreatmentId`, `attributionCapped`, `attributionCapHead` are published (288-324, 476-500). |
| Engine mutation | `saleGateForHerd` (`livestock-cohorts.ts` 1730-1955) validates scoped ids, checks quarantine/standstill, then group treatment courses via `withdrawalTicksRemaining`/`isWithdrawalComplete`, then individual `checkAnimalSaleAllowed` (759-770). Codes: `WITHDRAWAL_ACTIVE` (all scoped animals blocked), `COHORT_MIXED_WITHDRAWAL` (some blocked), `WITHDRAWAL_BLOCKED` (group course). `food-safety.ts#matchingWithdrawalActive`/`herdWithdrawalActive` (59-106) and `#lotWithdrawalProbe` (188-213) read **group treatments only**. `checkAnimalSaleAllowed` lapses individual stamps at `yearIndex×1460 + day×4`. |
| Scheduler / Night caller | Night `applyNightlyCopperDose` (`livestock-tick.ts` 1949) and Night hazard/material-vector exposure (1959-1980) stamp persisted withdrawal/quarantine truth that the gate reads; no scheduler-specific sale release path. |
| Persisted state & invariants | Group: `herd.treatments[]` with unique-ish `TRT-` ids and integer withdrawal ticks. Individual: `animal.withdrawalUntilYearIndex/Day`, `animal.diseaseId = copper_toxicity`, `herd.copperAttributionCapped`. Detail mode is fixed `individual` (`run-config.ts` 139, 235). |
| Observation / alert | `observe-views.ts#herdWithdrawalClocks` (3935-3968) and `w3-read-tools.ts#foodSafetyStatusTool` (429-452) enumerate **treatments only**, so individual copper stamps are absent from the countdown readouts; `observe-alerts.ts` 3171-3174 surfaces `withdrawal:N` via `herdWithdrawalTicks`, and 4182-4188 names copper cause from individual `diseaseId`. Release is observable as the countdown reaching zero, not as a player tool. |
| Ledger / NAV | Refusal posts no cash and removes no head (gate returns `gate.state`, unchanged except keyed evasion fine). NAV keeps the owned head/value until a lawful sale. `livestockNavValueCents` prices surviving head/health/condition. |
| Exact source symbols | `livestock-sale-gate.ts#livestockSaleGate`, `#livestockSaleEnablingTool`, `#livestockResidueTest`, `#ATTRIBUTION_CAP_HEAD`, `#LIVESTOCK_SALE_GATE_CODES`; `livestock-cohorts.ts#saleGateForHerd`, `#checkAnimalSaleAllowed`, `#checkCohortSaleAllowed`; `livestock-health.ts#withdrawalTicksRemaining`, `#isWithdrawalComplete`; `food-safety.ts#matchingWithdrawalActive`, `#herdWithdrawalActive`, `#lotWithdrawalProbe`; `observe-views.ts#herdWithdrawalClocks`; `w3-read-tools.ts#foodSafetyStatusTool`. |
| Evidence class | **source-verified** |

## Evidence matrix

| Material claim | Class | Source | Result |
|---|---|---|---|
| Withdrawal persists in ticks/days (28 d / 112 ticks) | source-verified | `COPPER_TOXICITY_WITHDRAWAL_DAYS`, `withdrawalTicksRemaining` 176-184 | Confirmed |
| Every live/product outlet calls the authoritative gate | source-verified | 7 `livestockSaleGate(` callers enumerated above | Confirmed |
| Non-destructive, specific refusal codes + enabling tool | source-verified | gate returns 505-750 with `gate.state` unchanged | Confirmed |
| Group vs cohort/individual codes are distinguishable | source-verified | `WITHDRAWAL_ACTIVE` / `COHORT_MIXED_WITHDRAWAL` / `WITHDRAWAL_BLOCKED` in `saleGateForHerd` | Confirmed, but tier-dependent (MC-02) |
| Documented group withdrawal is state-backed at all detail tiers | source-verified | individual branch of `applyCopperPoisoning` (837-903) appends no group treatment; `herdWithdrawalClocks`/`foodSafetyStatusTool` read treatments only | **No — MC-02 (Medium)** |
| Unscoped whole-flock sale of a capped, dosed flock stays blocked | source-verified | only 100 individuals stamped → `COHORT_MIXED_WITHDRAWAL` (still blocked unscoped); scoped clean-animal ids pass | **Partial — MC-02** |

## Stage verdict

Partially functional. The gate is single-source and safe-by-default, but the cap's implementation makes the outcome depend on whether the herd has `individuals`, and the group-withdrawal disclosure lacks a persisted group course in the live `individual` mode. See MC-02.

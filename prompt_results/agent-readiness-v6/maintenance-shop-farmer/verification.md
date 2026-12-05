# 45 Verification — scope and limits

## Compliance

No bash/shell, tests, lint, typecheck, `lat check`, scripts, or providers. Tools: read/glob/grep/lat_locate (locate: no matches for queried headings — direct reads used), write only under `prompt_results/agent-readiness-v6/maintenance-shop-farmer/`. No source/tests/catalogs/config/`lat.md/`/prompts modified. **Runtime not re-probed.** Labels: source-verified, historical (MSH-12 and prompt "resolved" notes), committed-artifact (README single-ruleset statement — context).

## Trace performed

Registry → dispatcher/validation → `get_machinery_status` → `manage_shop` (all actions) → `shop.ts` engine (`orderParts/onHandParts/maintenanceDue/openRepairJob/completeRepairJob/shopAlerts/upgradeShopBayHours`) → `schedule_maintenance` (Evening) → `createMachinerySystem` (wear pass, breakdown rolls, grounded/broken pauses, `completeReadyRepairs`, `runScheduledMaintenance`, odometer/lay-up/cold-exposure Night passes) → `repair_machine` dealer/yard handlers → value basis (`fullConditionValueCents/withRecomputedResale/realisticResaleValueCents/repairQuoteCents/dealerRepairQuoteCents/machineSaleQuoteCents/machineMaintenanceCostCents/repairDowntimeDays/readyTickAfterDays`) → event/fire/storm damage writes → fuel burn/refuel entry-level → scheduler pause/resume semantics (lat + pause sites) → ledger/scoring signatures (`postLedgerEntry` ledger.ts:147, `scoreFarmRun` scoring.ts:1033 — located, bodies not fully traced).

Caller-verified by grep: `completeRepairJob/openRepairJob/orderParts/upgradeShopBayHours` (shop tool only — no Night caller for shop completion, hence F45-6), `applyMachineWear/breakdownHazard/rollBreakdown` (machinery-system pass), `machineGrounded` (scheduler capability + machinery pass), `shopAlerts` (manage_shop due + observe-views:3411), `withRecomputedResale` (wear/repair/fire/storm/event sites listed in §6), `COLD_WEAR_MULTIPLIER/COLD_START_UPSET_PCT` (machinery.ts definitions + system uses).

## Limits

1. `refuel` handler verified at entry/call-site level (machinery-logistics.ts:755,954,1181; fuel-pricing.ts:42) — full grade/source validation body not line-traced; grade-gate claim rests on `fuelLotExitGate` location (fuel-pricing.ts:101) + lat. Marked scoped in §5.
2. Generated fallback schemas for `manage_shop`/`repair_machine` (no declared schemas in entries read) not enumerated from the long-line JSON; Exposed verdicts based on handler-read keys.
3. `assertStateInvariants` (invariants.ts:118) located by signature; shop-seam invariant coverage not line-audited — job/part retention claims rest on shop.ts writes read directly.
4. Dealer NAV-positivity (F45-3) is source-derived arithmetic on the two quote functions + appraisal factor; exact crossover condition varies with hours/age depreciation — direction and mechanism are certain, precise threshold not probed.
5. Ruleset split: README committed-artifact says single ruleset; some lat sentences still describe standard-era proxies. Shop-path verdicts are from current source; documentation drift noted only.

## Proposed probes (not run, operator authorization required)

F45-1: two bearing orders on different days → on-hand by day. F45-2: upgrade with/without cash. F45-3: dealer repair at condition 10/50/90 → charged vs `netNavCents`. F45-4: unbooked overdue machine across a Night. F45-6: shop job left incomplete past ready day → usability vs benefit timing. Fixed seed, 365-day horizon recorded per probe.

## Verdict restated

**Partially functional.** Technical: partial (loops live; parts/bay/service/dealer pricing defects). Economic: not established and adverse as priced (free capacity, lead bypass, NAV-positive dealer/service paths; no preventive-vs-reactive lane).

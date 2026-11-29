# Findings and fixes — maintenance-shop farmer (current-source re-run, 2026-11-29)

Re-derived by direct reads of current source at commit `b170effb`. Every claimed prior gap was re-opened against its current symbol; prior text is retained only as **historical** lead material. No fix was applied and no regression was executed. Material claims are **source-verified** or **committed-artifact**; runtime behavior is **not re-probed**.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| MSH-12 | Medium | 6,7 | Event damage sets `condition: 0` without resale recomputation while scoring reads the stored resale basis, so a damaged machine retains pre-damage NAV (line moved 519→706 since prior audit). | `src/farmbench/engine/events.ts:706`; `engine/machinery.ts#withRecomputedResale:453`; `engine/scoring.ts#scoreFarmRun` | source-verified | Call `withRecomputedResale` wherever event damage writes condition, or derive the scoring resale bucket from condition and catalog basis. | A damaged machine's NAV resale bucket falls after the damage event. | Condition drops to 0 while the resale bucket is unchanged (current behavior). |
| MSH-06 | Medium | 6,7 | `get_upkeep` exposes debt aggregates only under `realism_v1`, hiding accumulated upkeep debt in the default ruleset (line moved 682→696). | `src/farmbench/tools/registry/finance.ts:696` (gate), `:711-718`; `engine/machinery-system.ts#machineryLedgerDebtPoints` | source-verified | Publish a standard-ruleset summary (ledger size and total debt) with an explicit provenance label; keep the detailed comparison realism-only. | A standard run discloses that upkeep debt exists and names the enabling tool. | `get_upkeep` omits debt entirely under `standard` (current behavior). |
| MSH-08 | Low | 4 | `DEFAULT_SHOP_BAY_HOURS = 16` is a constant with no state field or upgrade tool, capping shop throughput all season. | `src/farmbench/engine/shop.ts:35`, `:90`, `:253`; `engine/state/invariants-extra.ts:1070` | source-verified | Add a persisted bay-hours field with a build/upgrade tool and invariant bounds. | An upgrade raises concurrent job capacity and is reflected in status reads. | Bay capacity stays 16 regardless of investment (current behavior). |

## Re-statused prior findings

- **MSH-10 — RESOLVED (source-verified + committed-artifact).** The prior High "no fixed-seed preventive-vs-reactive shop lane in `V6_PERSONA_LENSES`" no longer reproduces. `src/farmbench/validity/persona-lanes.ts:41,63` declares `v6-maintenance-shop-farmer`; `runner/lifecycle-drivers-environmental.ts:1746` spreads it into `V6_PERSONA_LENSES`; `runner/scenario-library.ts:847-853` runs it via `runV6PersonaCounterfactuals` with `gateDirectValueLaneSeams()` at `:850`; `lat.md/v6-remediation.md:19-23` documents the lanes. Caveat (not a finding): the lane is `proxy: true`, injects a fixed-value `CF-PERSONA-LOT`, runs only `end_phase`, and is 90 days (`persona-lanes.ts:20,131,146`), so it does not price scheduled-vs-reactive service.
- **MSH-12 — STILL OPEN (source-verified).** `events.ts:706` still writes raw `condition: 0`; no `withRecomputedResale` import/caller in that path.
- **MSH-06 — STILL OPEN (source-verified).** `finance.ts:696` still gates `debtByCategory` on `realism_v1`.
- **MSH-08 — STILL OPEN (source-verified).** `shop.ts:35` still fixes bay hours at 16 with no upgrade seam.
- **MSH-13 — RESOLVED (re-verified, source-verified).** Symbols exist; the prior 'absent' status is historical.
- **MSH-05 — CLOSED (re-verified, source-verified).** `maintenanceDue` exposes `hoursUntilService`/`dueInHours`.

## Now-fixed / re-verified items

- **Service Night wiring — FIXED (source-verified).** `createMachinerySystem` calls the service path and `machineMaintenanceCostCents`; cash failure and returned-to-service state are live.
- **Resale recompute — EXPANDED (source-verified).** `withRecomputedResale` (`machinery.ts:453`) has live callers in `crop-completion-harvest.ts:82,265`, `infrastructure-assets.ts:47,1147`, cold-exposure logic (`machinery-system.ts:52,1739`) and machinery configure. The event-damage seam MSH-12 remains the exception.
- **Breakdown helpers — FIXED (source-verified).** `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `machineGrounded` are live in `engine/machinery.ts`.
- **Shop tool registrations — RE-VERIFIED (source-verified).** After the `registry/machinery.ts` split, `get_machinery_status` (`:609`) and `schedule_maintenance` (`:1551`) remain registered, `repair_machine` is in `registry/machinery-repair.ts:48`, `refuel` in `registry/machinery-logistics.ts:484`, and `manage_shop` in `registry/shop.ts:26`.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 1 |

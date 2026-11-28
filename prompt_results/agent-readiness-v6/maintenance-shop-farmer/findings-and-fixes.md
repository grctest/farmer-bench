# Findings and fixes — maintenance-shop farmer

**Re-run metadata:** Re-derived by direct reads of current source at commit `b22a8a34` (2026-11-28). The prior v6 folder was committed at `265dcc16` (2026-11-27); every claimed gap was re-opened against current symbols. Prior text is retained only as **historical** lead material. No fix was applied during the audit; regression scenarios are **proposed, not executed**. Every claim is **source-verified** or **committed-artifact**; runtime behavior is **not re-probed**.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| MSH-10 | High (design) | 7 | No fixed-seed preventive-vs-reactive shop lane; `V6_PERSONA_LENSES` has no shop entry and the committed reference leaves seed 1 unprofitable (source-verified + committed-artifact). | src/farmbench/runner/lifecycle-drivers-environmental.ts:1589 `V6_PERSONA_LENSES`; src/farmbench/engine/scoring.ts#scoreFarmRun | committed-artifact + source-verified | Add a lane comparing scheduled parts/service against reactive repair on a published-profitable seed, measuring NAV and grounded days with `proxy:false`. | Preventive arm has higher terminal NAV and fewer grounded days than the reactive arm. | Both arms settle identically because condition never reaches settlement (regression guard). |
| MSH-12 | Medium | 6,7 | Event damage sets `condition: 0` without resale recomputation, while scoring reads the stored resale basis, so a damaged machine retains pre-damage NAV (source-verified). | src/farmbench/engine/events.ts:519; src/farmbench/engine/machinery.ts#withRecomputedResale:453; src/farmbench/engine/scoring.ts#scoreFarmRun | source-verified | Call `withRecomputedResale` wherever event damage writes condition, or derive the scoring resale bucket from condition and catalog basis. | A damaged machine's NAV resale bucket falls after the damage event. | Condition drops to 0 while the resale bucket is unchanged (current behavior). |
| MSH-06 | Medium | 6,7 | `get_upkeep` exposes debt aggregates only under `realism_v1`, hiding accumulated upkeep debt in the default ruleset (source-verified). | src/farmbench/tools/registry/finance.ts:660-715 (gate at :682); src/farmbench/engine/machinery-system.ts#machineryLedgerDebtPoints | source-verified | Publish a standard-ruleset summary (ledger size and total debt) with an explicit provenance label; keep the detailed comparison realism-only. | A standard run discloses that upkeep debt exists and names the enabling tool. | `get_upkeep` omits debt entirely under `standard` (current behavior). |
| MSH-08 | Low | 4 | `DEFAULT_SHOP_BAY_HOURS = 16` is a constant with no state field or upgrade tool, capping shop throughput all season (source-verified). | src/farmbench/engine/shop.ts:35; used by #openRepairJob:233,:253 | source-verified | Add a persisted bay-hours field with a build/upgrade tool and invariant bounds. | An upgrade raises concurrent job capacity and is reflected in status reads. | Bay capacity stays 16 regardless of investment (current behavior). |

## Re-statused prior findings

- MSH-10 — STILL OPEN (source-verified + committed-artifact). `lifecycle-drivers-environmental.ts:1589` re-read after the 2026-11-28 commits; no shop lane exists.
- MSH-12 — STILL OPEN (source-verified). `events.ts:519` still writes raw `condition: 0`; no `withRecomputedResale` import/caller in that path.
- MSH-06 — STILL OPEN (source-verified). `finance.ts:682` still gates `debtByCategory` on `realism_v1`.
- MSH-08 — STILL OPEN (source-verified). `shop.ts:35` still fixes bay hours at 16 with no upgrade seam.
- MSH-13 — RESOLVED (re-verified). Symbols now exist; prior 'absent' status is historical.
- MSH-05 — CLOSED (re-verified). `maintenanceDue` (`shop.ts:204`) exposes `hoursUntilService`/`dueInHours`.

## Now-fixed / re-verified items

- **MSH-13 — RESOLVED (re-verified, source-verified).** The stale claim that prompt-cited symbols are absent is false in current source: `repairQuoteCents` is live at `src/farmbench/engine/machinery.ts:855` (added at `ba031bc6`, 2026-11-10), `applyMachineOdometer`/`applyMachineLayUp` are real private functions at `src/farmbench/engine/machinery-system.ts:1501,1582` with callers at `:525-526`, and `MACHINE_LAY_UP_NOTICE` is at `:1499`. Residual documentation drift is path-only, not a dead helper.
- **Service Night wiring — FIXED (re-verified, source-verified).** `createMachinerySystem` calls the service path and `machineMaintenanceCostCents` (`machinery-system.ts:1808`); cash failure and returned-to-service state are live.
- **Resale recompute — EXPANDED (re-verified, source-verified).** `withRecomputedResale` (`machinery.ts:453`) now has callers in `crop-completion.ts:2486`, `infrastructure-assets.ts:897`, cold-exposure logic (`machinery-system.ts:1739`) and `machinery-configure.ts:558`; the event-damage seam MSH-12 remains the exception.
- **Breakdown helpers — FIXED (re-verified, source-verified).** `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `machineGrounded` are live at `machinery.ts:232,266,340,578`.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 2 |
| Low | 1 |

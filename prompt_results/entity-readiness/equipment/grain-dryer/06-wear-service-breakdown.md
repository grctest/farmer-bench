# Stage 6: Wear, service and breakdown

**Stage verdict: Not functional** — **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | FAIL | No wear/breakdown/service tool or action for the dryer. |
| Reachable | FAIL | No caller reaches the condition/hazard helpers. |
| Executed | FAIL | `dry_batch` checks `dryerIsServiced` but nothing ever makes a dryer unserviced in a reachable run. |
| Effective | FAIL | Running hours never reduce `conditionPct`; no mid-batch failure exists. |
| Observable and recoverable | FAIL | `DRYER_BROKEN` refusal exists but its named recovery tool cannot repair the dryer (GD-RECOVERY). |
| Settled and durable | PARTIAL | `DryerAssetState.conditionPct`/`outOfService` fields are validated when injected, but no writer maintains them. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; no service cost is ever posted. |

## Complete trace

- **Public tool/action + schema.** None. `manage_storage` action list (`storage.ts#2355-2404`) has no `service_dryer`, `repair_dryer` or wear action. `repair_machine` (`machinery-repair.ts#57`) targets `state.machinery.machines`, not `state.dryer`.
- **Registration / availability predicate.** `dryBatch` reads `persistedDryer` and calls `dryerIsServiced` (`storage.ts#586-592`: `outOfService !== true && (conditionPct === undefined || > 0)`); the gate is live, but with no writer of `outOfService`/`conditionPct` it can never fire in a reachable run. The Night path mirrors it (`automation-effects.ts#799-814` `AUTOMATION_DRYER_UNSERVICED`).
- **Handler / engine mutation.** `src/farmbench/engine/infrastructure-assets.ts#dryerServiceAdjustedBatch` (2492-2598) is the only condition/hazard-aware batch planner (computes `serviceFactor` from condition/out-of-service, `fuelStarved`, overflow → `commercialDryingFeeCents`) — **it has no callers** (source-verified grep across `src/`). `#serviceDryer` (2607-2658) is a priced 15,000c recovery writer — **also no callers**. `#DRYER_SERVICE_COST_CENTS = 15_000` (#2473) is published but never posted by a live path.
- **Scheduler/Night caller.** None for wear/breakdown. `machinery-system.ts#createMachinerySystem` applies wear/hazard to machines only; `state.dryer` is absent from its fleet pass.
- **Persisted state / invariants.** `state/invariants-extra.ts#assertDryerAssetState` (1230-1259) validates condition (0–100) and out-of-service boolean **if present**; no helper mutates them.
- **Observation / alert.** No dryer wear/failure notice in `observe.ts`/`observe-alerts.ts`; the only failure-facing code is `DRYER_BROKEN` from `dryBatch`, whose enabling tool is wrong (GD-RECOVERY).
- **Ledger/NAV.** `serviceDryer` would post a balanced `repairs`/`cash` line, but is dead; no dryer service cost ever reaches the ledger.
- **Evidence class:** source-verified.

## Entity-specific checks

- Condition/hazard path applies to dryer operation? **No** — helpers exist but unwired.
- Failed dryer removes capacity and leaves wet lot on its clock? **No** — unreachable.
- Observation alerts before failure? **No.**
- Service/burner/parts reachable with cost/time? **No** — `serviceDryer` is dead; no work-order binding exists for a dryer.
- Broken dryer cannot claim dried grain? **Partially** — the gate exists if a dryer is injected, but recovery is impossible.

## Findings

- **GD-WEATHER — Medium** — condition/derating helper dead and no storm path reaches the dryer.
- **GD-RECOVERY — High** — no reachable service path for a failed dryer.
- **GD-06 — High** — no dryer exists to wear or break.

Back to the [pack index](../README.md).

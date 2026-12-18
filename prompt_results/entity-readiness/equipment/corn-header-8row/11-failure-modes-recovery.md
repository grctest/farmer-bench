# Stage 11 — Failure modes and recovery

**Stage verdict: Partially functional** — every named failure has a specific, non-destructive rejection code and a recovery path, but the activation binding hole (High) and the invariant defense-in-depth gap (Low) mean two guard paths are weaker than advertised.

Persona: seed `ch8-audit-seed-2026` (recorded, not executed), `standard`, 365-day horizon. Evidence class: **source-verified**; runtime behavior not re-probed.

## Evidence matrix

| Failure | Rejection code | Recovery / enabling tool | Evidence | Class |
|---|---|---|---|---|
| Wrong header on soybean/small grain | `IMPLEMENT_INCOMPATIBLE` (+ `mismatchOverride=true` → priced 18% loss, not a warning) | remount correct header via `configure_machine` | `harvest.ts#headerMismatchAtOrder` 482–497; `application-constraints.ts#headerCompatibilityForCrop` 1444–1463; `registry-work-order-harvest.ts` 412–438 | source-verified |
| Header on a non-combine | `IMPLEMENT_INCOMPATIBLE` "header requires combine mount" | `configure_machine` to a combine | `machinery.ts#checkMachineConfigure` 940–954 | source-verified |
| Missed switch window / busy machine | `MACHINE_BUSY`, `CONTRACTOR_UNAVAILABLE`, queued capacity with `activate_work_order` hint | re-schedule, `activate_work_order` | `registry-work-order-activation.ts` 269–284; `tools/registry-work-orders.ts` 2721–2773 | source-verified |
| Rock ingestion / breakdown | 25,000c + 2-day downtime, `outOfService`/`readyTick`, `MACHINE_STORM_DAMAGE`/breakdown notice | `repair_machine`, `manage_shop` | `harvest.ts#rockIngestionOutcome` 516–527, `#applyHarvestDowntime` 534; `machinery-system.ts` 484–509 | source-verified |
| Storm-damaged lay-up | `MACHINE_STORM_DAMAGE` / `MACHINE_COLD_EXPOSURE` notice, capped 6 nights/year | `lay_up_machine`, `protect_flood_assets`, `repair_machine` | `infrastructure-assets.ts#applyMachineStormDamage` 1477–1534; `machinery-system.ts:2643` | source-verified |
| Sale of an already-sold header | `UNKNOWN_MACHINE` after removal; `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE`, `LEASED_MACHINE` guards | re-list / cancel work order / release lien | `machinery.ts` (tools) 1475–1519, 1580–1584 | source-verified |
| Second repair claim in one tick | `REPAIR_ALREADY_PENDING` / `ALREADY_SETTLED` | wait for `readyTick` | `machinery-repair.ts` 128–137, 328–334, 442–448 | source-verified |
| Unowned/undelivered header bind | **Gap (High)** at activation; configure path guarded | buy/deliver the header | `registry-work-order-activation.ts#resolveMachineBinding` 1388–1396 | source-verified |
| Invariant grounded/undelivered bind | **Gap (Low)** — `assertStateInvariants` checks existence/operator/binding but not grounded header or `outOfService` future `readyTick` | defense-in-depth only; runtime gates still apply | `state/invariants.ts` 933–961, 1356–1376 | source-verified |

## End-to-end trace

1. **Public tool / schema.** Recovery actions are the same exposed tools: `configure_machine`, `activate_work_order`, `repair_machine`, `lay_up_machine`, `sell_machine`, `manage_shop`, `manage_storage`; every rejection envelope carries `code` and often `enablingTool`. **Class:** source-verified.
2. **Registration / availability.** All registered once; `availableToolsForState` applies phase/state prerequisites, so an enabling tool is discoverable when its domain/state gate is met. **Class:** source-verified.
3. **Handler.** Rejections short-circuit before mutation: scope/configure checks return the original `state` (e.g. `registry-work-order-harvest.ts` 463–475, 486–496; `machinery-configure.ts` 291–342); ledger once-keys guard money writes. **Class:** source-verified.
4. **Engine mutation.** Guard paths do not mutate; the one exception is the priced mismatch acknowledgement, which intentionally stamps `headerMismatch: true` and charges the 18% loss. **Class:** source-verified.
5. **Scheduler / Night caller.** Paused work orders surface recovery notices (CHANGELOG "actionable work-order recovery alerts for machine-breakdown and weather pauses"); repair resumes `repairResumeWorkOrderIds`. **Class:** source-verified.
6. **Invariants.** `state/invariants.ts` duplicate-id and finite-bound sweeps; dispatcher post-invoke state check at 1620; the grounded/undelivered header invariant is missing (CH8-INVARIANT-GROUNDED). **Class:** source-verified.
7. **Observation / alert.** Codes are specific and non-destructive; alerts name the enabling tool (`repair_machine`, `configure_machine`, `sell_grain`, `buy_machine`, `release_lien`, `borrow_operating_line`). **Class:** source-verified.
8. **Ledger / NAV.** A rejected work order leaves cash and inventory unchanged because the dispatcher commits only OK envelopes; failed auction fee posts once; repair once-key prevents double cash. **Class:** source-verified.

## Resolved since prior audit

- The configure-time "bare attachment id" acceptance is resolved (`resolveFleetBinding`); the activation-time equivalent is re-reported as CH8-FLEET-RECORD.
- Invariants running only at effect/tick boundaries is resolved (dispatcher 1620 + tick 116–118); the *content* gap is the new Low finding.

## Findings

- **CH8-FLEET-RECORD** (High, Open) — activation binds a catalog-only header. Fix at `registry-work-order-activation.ts#resolveMachineBinding`.
- **CH8-INVARIANT-GROUNDED** (Low, Open) — add active/reserved order and header-binding checks to `assertStateInvariants`.

## Verdict rationale

Named failures are covered with specific codes and recovery paths, and rejections are non-destructive. Two guard paths are incomplete (activation fleet ownership; invariant defense-in-depth), so Partially functional rather than Fully functional. No runtime probe performed.

Back to the [pack index](README.md).

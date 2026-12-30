# Stage 9 — Failure modes and recovery

**Stage verdict: Fully functional (source-verified), with one weak hint.**
Every listed failure has a specific, non-destructive code and a named recovery
tool; the missing-attachment refusal points at `configure_machine` even when
the blade is not owned (Low, BLF-L1). No runtime probe was performed.

Seed `1`, ruleset `realism_v1`, opening scenario `buildStartingState`, horizon
365 days.

## Requirement

Enumerate a missing attachment, mismatched job, grounded site, empty tank,
breakdown, cold-start refusal and lien-blocked sale; each rejection must be
specific, non-destructive and recoverable.

## Evidence matrix

| Failure | Code | Non-destructive | Recovery path (source-verified) | Source |
|---|---|---|---|---|
| Missing attachment (required id not bound/owned) | `IMPLEMENT_INCOMPATIBLE` + `requiredAttachmentId` | yes (no state returned changed) | `enablingTool: configure_machine`; if the blade is not in `state.machinery.machines` the hint should be `buy_machine` (BLF-L1) | `src/farmbench/engine/scheduler/machine-capability.ts` |
| Mismatched job (e.g. spray/till on a blade) | `NO_CAPABLE_EQUIPMENT` / `IMPLEMENT_INCOMPATIBLE` ("configured implement cannot perform …") | yes | `enablingTool: configure_machine`; bind a capable attachment or buy one | same |
| Wrong construct sub-task (via `configure_machine operation=dig` on blade) | `WRONG_ATTACHMENT` | yes | reconfigure with the correct attachment (`configure_machine`) | `checkMachineConfigure` → `constructAttachmentGate` |
| Grounded site (untrafficable field) | `WORK_ORDER_PAUSED` (status `paused_weather`) | yes (pauses only) | wait for the window (`advance_one_day`) or set `trafficOverride` (priced extra wear/fuel) | `src/farmbench/engine/scheduler/index.ts` trafficability gate |
| Empty tank | `FUEL_EMPTY` on activation; paused order reason `machine refuel — tank dry` | yes | `refuel` (then `activate_work_order`); `enablingTool` on alert is `refuel` | `machineCapabilityVerdict`; `createMachinerySystem`; `observe-views.ts` |
| Breakdown | `outOfService` + `readyTick`; paused order `machine breakdown` | yes | `repair_machine` then `activate_work_order`; paused operator-held orders resume from `repairResumeWorkOrderIds` | `createMachinerySystem`; `observe-views.ts` |
| Cold-start refusal (summer diesel, freezing) | `COLD_START_REFUSED` | yes | `refuel` with winter diesel, or `lay_up_machine` / `unlay_machine` | `machineCapabilityVerdict` (`COLD_START_UPSET_PCT`) |
| Grounded machine (condition < 40) | `MACHINE_OUT_OF_SERVICE` ("grounded_until_serviced") | yes | `repair_machine`; observation alert names it | `machineGrounded` / `machineCapabilityVerdict` |
| Overdue service (100 h / 500 km) | `DUE_SERVICE` | yes | `schedule_maintenance` (phase E) then Night | `machineServiceOverdue` |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | yes | `pay_off_lien` then `release_lien` (guard supplies `enablingTool`) | `sell_machine`; `list_machine_auction`; `lienSaleGuard` |
| Leased kit sale | `LEASED_MACHINE` | yes | return at lease expiry (`terminate_lease` hint) | `sell_machine`; `list_machine_auction` |
| Refused sale while in use | `MACHINE_IN_USE` | yes | `cancel_work_order` | `sell_machine` |
| Lay-up refused | `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `MACHINE_BUSY` | yes | repair/build a shed or free space; `dry_run` preview is `PREVIEW_ONLY` | `layUpToolEntry` |
| Configure before bind (current contract) | accepted for a single-capability attachment | n/a | `plannedOnly: true` or charged to a live order | `configureMachineToolEntry` |

## End-to-end trace

- **Exposed** — all refusal codes are registered in
  `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`/`TOOL_RESULT_CODES`
  (e.g. `IMPLEMENT_INCOMPATIBLE`, `NO_CAPABLE_EQUIPMENT`, `FUEL_EMPTY`,
  `COLD_START_REFUSED`, `DUE_SERVICE`, `SALE_REQUIRES_LIEN_RELEASE`).
- **Reachable** — each refusal is produced by the same validator the success
  path uses (`machineCapabilityVerdict`, `resolveFleetBinding`, `lienSaleGuard`,
  `coveredShedForLayUp`), before any state write.
- **Executed** — handlers return the original `state` unchanged on rejection;
  the dispatcher classifies codes via `classifyToolError`/`toolStatusForCode`
  and does not commit a change.
- **Effective** — every refusal names the prerequisite and the enabling tool,
  and the observation layer repeats it (alerts / paused order hints).
- **Observable and recoverable** — after the named action (buy/configure/refuel,
  repair, schedule_maintenance, wait/override, lien release), the same call
  succeeds; there is no hidden-state lock.
- **Settled and durable** — rejections post no ledger entry; recoveries post
  exactly once.
- **Repeatable** — the three-strike call lock clears at the next phase
  (`LIMIT_REACHED` with `lockedUntilPhase`), so an agent can retry after fixing.

## Notes

- BLF-L1: the `requiredAttachmentId` mismatch path sets
  `enablingTool: 'configure_machine'` unconditionally; when `requiredAttachmentId`
  is not in `state.machinery.machines` it should say `buy_machine`. The
  `attachmentKind` path already names `buy_machine`.
- No runtime probe was performed.

# Stage 11 — Failure modes and recovery

**Stage verdict: Fully functional**

## Evidence matrix

| Failure mode | Rejection code / guard (source) | Enabling tool (disclosed) | Non-destructive? | Evidence class |
|---|---|---|---|---|
| Breakdown mid-construction | `outOfService` + `readyTick`, order → `paused_operator` (`machinery-system.ts` lines 476–510, 555–570) | `repair_machine` | Yes | source-verified |
| Empty tank | `dry` → order pause `machine refuel — tank dry` (`machinery-system.ts` lines 511–517, 588–599); `FUEL_RESERVE_LOW` alert (`observe.ts` line 301) | `refuel` | Yes | source-verified |
| Grounded site (condition <40) | `MACHINE_OUT_OF_SERVICE` / `grounded_until_serviced` (`machine-capability.ts` lines 185–196; `resolveFleetBinding` lines 103–115) | `repair_machine` | Yes | source-verified |
| Untrafficable / frozen field | `TRAFFICABILITY` / frozen pause (`work-windows.ts#assessWorkWindow`; `machinery-system.ts` lines 275–304) | `manage_work_windows` / `install_tile` | Yes | source-verified |
| Mismatched / unowned attachment | `IMPLEMENT_INCOMPATIBLE` (`checkMachineConfigure` lines 928–939; `machineCapabilityVerdict` lines 385–423); `UNKNOWN_MACHINE` (`resolveFleetBinding`) | `configure_machine` / `buy_machine` | Yes | source-verified |
| Cold-start refusal / ungraded fuel | `coldStartFailureRisk = 0.25` risk stamp; `VALIDATION_ERROR` for ungraded lot (`machinery-logistics.ts` lines 1029–1044) | `refuel` (winter grade) / `lay_up_machine` | Yes | source-verified |
| Missing parts | `INSUFFICIENT_PARTS` / `NO_SPARE_PARTS_LOT` (`machinery-repair.ts` lines 248–259) | `manage_shop` / `order_parts` | Yes | source-verified |
| Structure still failing after partial job | `repair_structure` bounded gain, `STRUCTURE_AT_FULL_CONDITION`, storm cap 40% (`machinery-repair.ts` lines 570–585; `infrastructure-assets.ts` line 123) | `start_work_order` / `activate_work_order` | Yes | source-verified |
| Storm damage exceeding 40% cap | `applyStructureWeatherDamage` clamps severity to 10–40% (`infrastructure-assets.ts` lines 1307–1360) | `repair_structure` | Yes | source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` (`lender.ts#lienSaleGuard`; sell + auction handlers) | `release_lien` / `pay_off_lien` | Yes | source-verified |
| Rejected construction rolls back | handlers return `{ state, code, data }` with the original state; dispatcher commits only on success (`dispatcher.ts` line 1618 onward) | n/a | Yes | source-verified |

## Complete loop trace

- **Exposed.** Every failure has a named code emitted by a provider-visible tool or an engine notice with an `enablingTool`; enabling-tool references are validated against provider-visible names (`src/farmbench/engine/enabling-tool-integrity.ts#assertRegisteredToolsInstalled`).
- **Reachable.** Rejection paths are exercised before any state mutation: ownership, cash, delivery, service, grounding, capacity, grade, reserve and lien checks all return early with the unchanged state object (e.g. `configure_machine` returns `{ state, code: binding.code, data: binding.data }`; `sell_machine` returns `{ state, code: 'SALE_REQUIRES_LIEN_RELEASE', ... }`).
- **Executed.** The dispatcher validates/normalizes arguments, calls the handler, and commits `result.state` only if invariants pass; a rejected call charges a round but never commits state. Breakdown/dry/grounded pauses are applied by `pauseWorkOrder` with `pausedReason`, and recovery resumes exactly the persisted `repairResumeWorkOrderIds` or falls back to scheduler machine-breakdown recovery.
- **Effective.** No action consumes hours, cash, inventory or condition when rejected: the "unknown or non-construct attachments are refused" test path confirms `unknown.state === staged` for a failed configure (test read only, not executed). A failed auction reserve posts exactly one 7,500¢ fee and marks the listing `not_sold`; a repeat settle returns `NEEDS_RELIST` without a second charge.
- **Observable and recoverable.** `get_observation` carries alerts, deadlines and opportunities from the same seams; notices name the next tool (`refuel`, `configure_machine`, `repair_machine`, `repair_structure`, `lay_up_machine`, `release_lien`). Read-only result codes are classified as successes where appropriate (`providers/prompt.ts`).
- **Settled and durable.** Recovery actions post balanced entries once; `readyTick`, `coldExposureCount`, `pausedReason`, `relistCostCents` and lien markers persist across ticks. Post-invoke invariants (`assertStateInvariants`) and phase-boundary checks guard every commit.
- **Repeatable and economical.** Guard paths fail safely and deterministically: repeated refusal returns the same code and unchanged state; the same seeded hazard rolls the same breakdown/noise coordinate. No harness crash path was found in the analyzed handlers. No runtime probe was performed.

**Bottom line:** All eleven enumerated failure modes have specific, non-destructive rejections with actionable recovery tools, and rejected construction rolls back without free condition, hours or cash.

# Findings and fixes — delivery enforcement

Verdict **READY-WITH-GAPS**: the run-level delivery seam exists and is honoured by logistics, but
`sell_spot` silently bypasses it in the default run.

## F1 [High] `sell_spot` bypasses the run-level delivery mandate in a standard run

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` (`:86-100`,
  `:288-293`) versus `src/farmbench/engine/market-system.ts#deliveryEnforcementEnabled` (`:269-298`).
- **Why:** `deliveryEnforcementEnabled` returns true for `configId === 'standard'` (the scenario
  config, `scenario.ts:769`), but `hasDeliveryInfrastructure` does not include that case, so
  `enforceDelivery` is forced false and neither DELIVERY_REQUIRED nor DELIVERY_DEFERRED is evaluated.
  The sale settles direct without reporting the ignored mandate.
- **Fix:** delete the local `hasDeliveryInfrastructure` guard (call `effectiveDeliveryEnforcement`
  directly), or add `state.configId === 'standard'` to it; echo the authority in the result.
- **Evidence:** source-verified.

## F2 [Medium] Booking result carries no next step or estimated cost

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:362-390` (`scheduleHaulBooking`
  branch); `src/farmbench/tools/registry/logistics.ts#schedule_delivery`.
- **Why:** the agent gets `DELIVERY_SCHEDULED` without the booking id's follow-up tool or the
  freight/handling/queue estimate the enforced settlement will charge.
- **Fix:** return booking id, `nextTool: haul_load`, and the estimated delivery cost.
- **Evidence:** source-verified.

## F3 [Low] "Delivered" is inferred from storage location, not this season's haul

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:338-341`.
- **Why:** a lot already stored at the elevator or destination skips delivery even if it was never
  hauled this year.
- **Fix:** require a completed haul record for the lot/season, or document the storage shortcut.
- **Evidence:** source-verified.

## F4 [Low] Enforcement is recomputed, never persisted

- **Where:** `src/farmbench/engine/market-system.ts#deliveryEnforcementEnabled`.
- **Why:** the agent cannot read historical enforcement from state, and observation does not expose it.
- **Fix:** publish it in observation; optionally stamp it on the run config.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `deliveryEnforcementEnabled` is escalate-only: a caller `false` cannot disable it
  (`market-system.ts:269-298`; `markets-tool-sell-spot.ts:861-865`).
- **source-verified** Both sell branches exist and refuse or defer before any cash moves
  (`markets-tool-sell-spot.ts:342-360`, `:723-745`).
- **source-verified** When enforced, the booking path checks phase slots and per-destination capacity
  including NPC occupancy, and settlement posts freight/handling/queue costs through the real ticket.
- **source-verified** `settle_elevator` and `schedule_delivery` honour the same run-level authority.

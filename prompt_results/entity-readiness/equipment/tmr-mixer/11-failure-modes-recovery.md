# 11 — Failure modes and recovery

## Scope

Enumerate every TMR-mixer failure mode, and verify each rejection is specific, non-destructive, discloses a next enabling tool, re-binds on retry without double-charging, and never turns a failed mix into milk/cash/inventory.

## Failure-mode matrix

| Failure | Code | Enabling tool / next step | Destructive? | Evidence |
|---|---|---|---|---|
| Missing component | `INSUFFICIENT_INVENTORY` (`missing`) | none supplied | no mutation | source-verified |
| Short/empty component lot | `INSUFFICIENT_INVENTORY` (`lotId`, `component`) | none supplied | no mutation | source-verified |
| Bad share ratios | `VALIDATION_ERROR` | none needed | no mutation | source-verified |
| No wagon / wrong wagon | `NO_CAPABLE_EQUIPMENT` | `repair_machine` / `schedule_maintenance` / `buy_machine` | no mutation | source-verified |
| Wagon not delivered | `MACHINE_NOT_DELIVERED` | `get_machinery_status` | no mutation | source-verified |
| Grounded / broken wagon | `NO_CAPABLE_EQUIPMENT` | `repair_machine` | no mutation | source-verified |
| Laid-up wagon | `NO_CAPABLE_EQUIPMENT` | `get_machinery_status` (should be `unlay_machine` / `draw_machine_from_layup`) | no mutation | source-verified |
| Service overdue | `NO_CAPABLE_EQUIPMENT` | `schedule_maintenance` | no mutation | source-verified |
| Lease expired | `NO_CAPABLE_EQUIPMENT` | `buy_machine` | no mutation | source-verified |
| Frozen silage / soaked hay | `FEED_FROZEN` / `FEED_SOAKED` | `mix_tmr` | no mutation | source-verified |
| Muddy/frozen pad | `PAD_UNTRAFFICABLE` | `mix_tmr` | no mutation | source-verified |
| Fuel at reserve | `FUEL_RESERVE_LOW` | `refuel` → **refuses** `POWER_UNIT_REQUIRED` | no mutation | source-verified (TMR-F01) |
| Cold-start failure | **does not exist** | — | — | source-verified (TMR-F04) |
| Repair refused (cash/parts/skill) | `INSUFFICIENT_CASH`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL`, `NO_OPERATOR`, `OPERATOR_EXHAUSTED` | named per code | no mutation | source-verified |
| Repair replay | `ALREADY_SETTLED` / `REPAIR_ALREADY_PENDING` | wait for `readyTick` | no mutation | source-verified |
| Failed auction | `not_sold` + 7,500 c once | `relist_machine_auction` | one fee only | source-verified |

## Trace

Every branch in `mix_tmr` returns `{ state, code, data }` **without writing** until after the fuel check, so a failed mix never becomes milk, cash or inventory. The only state write before a condition refusal is the in-memory weather gathering.

The retry paths that cost money are:
- `mix_tmr` retry after conditions fixed: re-validates and charges fuel/wear once.
- `repair_machine` retry: blocked by `REPAIR_ALREADY_PENDING` or the settlement once-key.
- `settle_machine_auction` on `not_sold`: refused until relisted; the 7,500 c fee is posted once.

## Specificity / recovery gaps

1. **Fuel dead-end (High, TMR-F01)** — the only named recovery is `refuel`, which refuses the wagon.
2. **Missing component (Low, TMR-F11)** — no `enablingTool` and no available kg in the response.
3. **Laid-up wagon (Low, TMR-F12)** — hint is a read tool.
4. **Cold start (Medium, TMR-F04)** — no failure exists, so no recovery path.
5. **Caller-declared conditions (High, TMR-F02)** — omitting flags avoids every rejection with no consequence.

## Gate verdicts

- **Rejection specificity:** mostly pass; two missing hints.
- **Non-destructive:** pass — all refusals return the original state.
- **Actionable next step:** **partial** (secondary refuel is broken).
- **Retry safe:** pass — no double charges in the retryable financial paths.
- **No mint on failure:** pass.

## Status

Evidence class: `source-verified`. Runtime probe: not performed. Outcome: **partially functional**.

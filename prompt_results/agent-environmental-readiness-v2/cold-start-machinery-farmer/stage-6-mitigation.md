# Stage 6 — Mitigation (warm, refuel, avoid)

The agent must be able to change the cold-start outcome.

## Evidence matrix

| Mitigation | Available | Evidence |
|---|---|---|
| Winter-grade refuel | Yes — stamps `winterDiesel`, clears gelling and cold-start risk | `src/farmbench/tools/registry/machinery-logistics.ts:905,934,993`; `src/farmbench/engine/machinery.ts:1498-1499` |
| Lay-up / unlay | Yes, both directions | `src/farmbench/tools/registry/machinery-logistics.ts:1391,1626` |
| Avoid cold start (dispatch refusal) | Yes, forces the agent to refuel first | `src/farmbench/engine/scheduler/machine-capability.ts:266-284` |
| Warm-up action | **No tool exists** | no `warm_machine`/`warm_up` handler in `src/farmbench/tools` |
| Fuel reserve guard | Yes | `src/farmbench/engine/machinery-system.ts:2275-2304` |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** `refuel`, `lay_up_machine`, `unlay_machine`.
- **Registration/availability:** all three are machinery registry entries
  (`src/farmbench/tools/registry/machinery.ts:2004-2005`; `machinery-logistics.ts:1391,1626`).
- **Handler:** refuel writes fuel and winter grade; lay-up stamps protection and posts 8,500c.
- **Engine mutation:** `winterDiesel`, `fuelTankL`, `laidUp`, `layUpYearIndex`.
- **Scheduler/Night caller:** `COLD_START_REFUSED` before work; Night cold exposure honours lay-up cover.
- **Persisted state/invariants:** lay-up protection is year-scoped (`machinery-system.ts:2351-2361`).
- **Observation/alert:** `FUEL_GELLING_RISK`, `FUEL_RESERVE_LOW`, `MACHINE_LAID_UP`.
- **Ledger/NAV:** refuel posts fuel expense; lay-up posts repairs/cash 8,500c.
- **Source symbol file:line:** `src/farmbench/tools/registry/machinery-logistics.ts:761-1084,1391-1720`.
- **Evidence class:** source-verified.

## Verdict

**Partially functional.** Refuel and lay-up genuinely change outcomes, and dispatch refuses cold starts until
the agent acts. There is no warm-up action, and a machine without a fuel tank can never be winterized
(`winterDiesel` has no write path without a tank), so implements remain on the refused path (F4/F5).

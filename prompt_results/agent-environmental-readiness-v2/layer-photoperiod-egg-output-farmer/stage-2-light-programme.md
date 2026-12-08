# Stage 2 - Light programme

Does the agent set light hours through a real tool with bounded cost and a persisted value?

**Verdict: Partially functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `manage_poultry action=light` with `hours`. |
| Reachable | Yes | Registered poultry tool group. |
| Executed | Source-verified | `src/farmbench/tools/registry/poultry.ts` routes to `setLayerLightProgram`. |
| Effective | Yes | Persists `photoperiodHours` on a laying or rearing batch. |
| Observable/recoverable | Yes | Status reads the persisted hours; the action can be called again. |
| Settled/durable | Yes | The value lives on the batch seam. |
| Repeatable/economical | Partial | Repeatable, but free and only first-batch targetable. |

## Per-stage trace

- **Tool/schema:** `manage_poultry` action `light`, args `herdId`, `hours` (`src/farmbench/tools/registry/poultry.ts:32-45`).
- **Registration/availability:** `poultryToolEntries`, `manage_poultry`.
- **Handler:** `setLayerLightProgram` (`src/farmbench/engine/poultry.ts:395`).
- **Engine mutation:** validates `8 <= hours <= 18`, finds the first batch whose phase is `laying` or `rearing`, and writes `photoperiodHours`; returns `costCents: 0` (`src/farmbench/engine/poultry.ts:406-425`).
- **Scheduler/Night caller:** direct `M/A/E` tool call; no work order.
- **Persisted state/invariants:** `PoultryBatchState.photoperiodHours` is a bounded number on the batch; the 8-18 range is enforced at the handler and mirrored by the persisted-state invariant at `src/farmbench/engine/state/invariants-livestock.ts:272-273`.
- **Observation/alert:** status and alerts report the value and warn below 14 h (`src/farmbench/engine/poultry.ts:807-814`, `821-874`).
- **Ledger/NAV:** no posting. `costCents` is zero and no energy, labour or equipment account is debited.
- **Source symbols:** `setLayerLightProgram`; `LAY_LIGHT_HOURS_MIN` (8), `LAY_LIGHT_HOURS_MAX` (18), `STIMULATORY_LIGHT_HOURS` (14).
- **Evidence class:** source-verified.

## What works

The light value is real, bounded and persisted. It is the value the lay multiplier reads, not a display label.

## What is broken or missing

The programme is free: there is no electricity or labour charge, so extending from 14 to 18 hours has no modelled cost and the agent faces no economic tradeoff. Finding `ENV75-M1`. The handler also always edits the first laying/rearing batch, so a second batch in the same flock cannot be controlled. Finding `ENV75-M2`.

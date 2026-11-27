# Stage 2 — Acquisition (chicken)

**Stage verdict:** Partially functional.

**Scope:** `buy_livestock` for `layer`/`broiler` and aliases, `order_input` for feed/bedding, pending deliveries, cash and confined/range housing caps; verify returned herd id and starter reserves.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` | source-verified | Reached via livestock group entries. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#fallbackInputSchema` | source-verified | Species aliases normalized in handler. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Cash/bankruptcy gate applies. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1034` | source-verified | No `lactationDay`/poultry-cycle write at purchase. |
| Engine mutation | `src/farmbench/engine/housing.ts#checkHousingCapacity` | source-verified | Cap enforced on placement, not bare purchase. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Delivery work orders settle at Night. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState` | source-verified | Cycle only exists after `register`. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` (`pendingInputs`) | source-verified | Undelivered inputs disclosed. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Purchase debits cash, credits livestock. |

## Positive path

A correct agent buys laying/broiler head, orders feed and bedding, waits for `pendingInputs` to clear, then registers the flock; cash invariant holds because purchases post balanced ledger lines.

## Negative / guard path

Buying more head than housing allows is rejected on placement via `checkHousingCapacity` in `placeChicks` (`src/farmbench/engine/poultry.ts:283-297`) with `HOUSING_FULL` and `enablingTool:'create_housing'`. Purchase itself does not seed a poultry cycle, so an unregistered flock uses the legacy head-count accrual path.

## Findings

- CHK-05 (High): partial disposals retain full herd value — [findings-and-fixes.md](findings-and-fixes.md).

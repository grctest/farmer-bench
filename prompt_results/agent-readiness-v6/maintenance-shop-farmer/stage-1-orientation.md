# Stage 1 — Orientation

Goal: `get_machinery_status`, `manage_shop action=due|status`, `get_observation`; verify
condition, engine hours, service countdown, parts ETAs/on-hand stock, bay hours, open jobs,
grounded/out-of-service state and recovery tools.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `manage_shop` one entry, order 112.1, domain `machinery`, phase `M/A/E` (`src/farmbench/tools/registry/shop.ts:23-33`) |
| Reachable | Pass | no cash prerequisite for reads |
| Executed | Pass (source) | `due`/`status` return state-derived views (`shop.ts:37-58,113-127`) |
| Effective | Pass (source) | `maintenanceDue` reads the 100-hour and 500-km clocks plus infrastructure inspections (`src/farmbench/engine/shop.ts:251-286`) |
| Observable | Pass | each due line carries `enablingTool: manage_shop`; alerts carry ids (`shop.ts:42-57`) |
| Settled/durable | N/A | read-only |
| Repeatable | Pass | pure reads |

## Trace

- **Tool/schema:** `manage_shop` with `action` in `due | order | open | complete | upgrade | status`.
- **Registration:** `shopToolEntries` (`src/farmbench/tools/registry/shop.ts:23`).
- **Handler:** `shopToolEntries[0].tool.invoke`.
- **Engine mutation:** none for `due`/`status`.
- **Scheduler/Night caller:** `createMachinerySystem` runs the fleet pass; shop job readiness is surfaced by `shopAlerts`.
- **Persisted state/invariants:** `extendedSystems.shop` is optional; `shopFor` clamps `bayHours` to `0..64` (`shop.ts:92-105`).
- **Observation/alert:** `shopAlerts` (overdue, ready, replacement cover) (`shop.ts:449-539`).
- **Ledger/NAV:** none on read.
- **Source symbols:** `shopToolEntries`, `maintenanceDue`, `shopAlerts`, `shopFor`.
- **Evidence class:** source-verified.

Verdict: **fully functional (source)** for reads. Runtime: not re-probed.

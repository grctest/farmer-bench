# Stage 1 — Identity and authority

**Stage verdict: partially functional.**

The engine issues the annual call on day 30 from persisted membership equity, but a member tool can schedule an additional call on any day, so the obligation is not engine-only.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | Member tools `coop_capital_call` (`src/farmbench/tools/registry/finance.ts:1938`) and `schedule_coop_capital_call` (`:2034`); engine producer internal. |
| Reachable | Requires `extendedSystems.coop` with positive equity for the engine (`coop-system.ts:118-120`); the member tools require a co-op membership (`finance.ts:1952-1959`, `2072-2079`). |
| Executed | `scheduleEngineCoopCapitalCall` (`coop-system.ts:114-140`) called from `lending-night.ts:128`; manual `schedule_coop_capital_call` (`finance.ts:2040-2133`). |
| Effective | Engine: only day 30, guard key `coop_call_scheduled:<year>` (`coop-system.ts:120-123`), id `COOPCALL-ENGINE-<year>` (`:126`). Manual: any day, id `COOPCALL-<year>`, guarded only by an existing scheduled item for the same due year (`finance.ts:2091-2107`). |
| Observable | `get_upcoming_obligations` lists co-op calls with `enablingTool` (`observe.ts:3383-3390`); `coopDefaultExposure` published when unpaid/debt > 0 (`registry/finance.ts:988-1004`). |
| Settled | No posting at issue; the scheduled item is the obligation. |
| Repeatable | Engine key prevents a second engine call; it does not see a manually scheduled call. |

## Trace

- Persisted membership: `extendedSystems.coop.equityCents` (`coop-system.ts:95-98`).
- Engine id/guard: `COOPCALL-ENGINE-<year>` + `coop_call_scheduled:<year>` (`coop-system.ts:122-139`).
- Manual id/guard: `COOPCALL-<year>` + existing-by-due-year (`finance.ts:2091-2121`).
- Night order: `scheduleEngineCoopCapitalCall` → `settleDueCoopCapitalCalls` → `settleOverdueCoopCalls` (`lending-night.ts:128-130`).

## Assessment

Because the manual guard checks only `scheduled` for the due year and the engine guard checks only an applications key, scheduling manually before day 30 produces two calls due on day 44. Finding COOP-01 (High).

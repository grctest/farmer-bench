# Stage index — `sugar_beet` end-to-end trace

Gates: E = Exposed, R = Reachable, X = Executed, F = Effective, O = Observable/recoverable,
S = Settled/durable, P = Repeatable/economical. All evidence below is **source-verified**
unless labelled otherwise; **no runtime probe** was performed. Each stage has its own document
with an evidence matrix and the complete trace (public tool/action + schema, registration and
availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and
invariants, observation/alert, ledger/NAV, exact source symbol, evidence class).

| # | Stage document | Gates | Result |
|---|---|---|---|
| 1 | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) | E R X F O S P | fully functional (Low `SB26-08`) |
| 2 | [stage-02-site-and-soil.md](stage-02-site-and-soil.md) | E R X F O S P | fully functional |
| 3 | [stage-03-nutrition.md](stage-03-nutrition.md) | E R X F O S P | fully functional |
| 4 | [stage-04-weather-and-climate.md](stage-04-weather-and-climate.md) | E R X F O S P | fully functional |
| 5 | [stage-05-management-practices.md](stage-05-management-practices.md) | E R X F O S P | fully functional |
| 6 | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) | E R X F O S P | fully functional |
| 7 | [stage-07-growth-and-monitoring.md](stage-07-growth-and-monitoring.md) | E R X F O S P | fully functional (Low `SB26-07`) |
| 8 | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) | E R X F O S P | fully functional (Low `SB26-06`) |
| 9 | [stage-09-harvest-execution-and-grading.md](stage-09-harvest-execution-and-grading.md) | E R X F O S P | fully functional |
| 10 | [stage-10-sale-economics.md](stage-10-sale-economics.md) | E R X F O S ✓ / P partial | **partially functional** (High `SB26-01/02/03`, Medium `SB26-05`) |
| 11 | [stage-11-storage-clamp.md](stage-11-storage-clamp.md) | E R X F O ✓ / S P partial | partially functional (Medium `SB26-04`) |
| 12 | [stage-12-unsellable-output.md](stage-12-unsellable-output.md) | E R X F O S P | fully functional |
| 13 | [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md) | E R X F O S ✓ / P unverified | not verifiable |

Common plumbing (source-verified): one `TOOL_REGISTRY` with uniqueness assertion
(`src/farmbench/tools/registry.ts#844`, #908-917), `providerVisibleTools`/`exportToolSchemas`
admission via `isAgentAdmitted` (#962, #968, #1157), phase/state availability via
`availableToolsForState` (#1054), argument normalization/validation
(`registry-types.ts#354`, `runner/tool-validation.ts#252`), and dispatch/idempotency via
`runner/dispatcher.ts#944-1047`. No placeholder/shadow registration was found for any
sugar-beet tool named below.

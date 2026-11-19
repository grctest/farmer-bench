# Integration audit — index

This folder audits whether FarmBench is genuinely wired end-to-end for an AI agent that must operate a farm through tool calls over one 365-day year and turn a profit.

## Scope and method

- Read every non-test document under `lat.md/`, plus the root `README.md`, as the authoritative statement of intended design.
- Read the associated `src/farmbench/**/*.ts` integration points to verify actual wiring: tool registry, dispatcher, provider session/prompt, engine tick/system assembly, optional Night advance passes, delegation, lifecycle drivers, and the dead-code gates.
- Out of scope by request: farmer home life, household detail, and post-death succession planning. Household draw appears only where it is an automatic cash-flow obligation.
- Findings are written from the code as shipped. Where the docs and code disagree, both are cited.
- The `bun` runtime is not installed in the audit environment, so dynamic runs (e.g. `farmbench run --driver scripted_farm_year`) could not be executed. All findings are from static tracing of the shipped source; acceptance checks for fixes are specified so they can be executed in a Bun environment.

**References** use lat.md section ids (e.g. `[[tools#Agent tools]]` → `lat.md/tools.md#Agent tools`) and `file:line` source locations.

## Overall verdict

The engine *physics* and the *tool surface* are far more complete than the README suggests: all documented tool groups are registered, and nearly every optional enterprise's Night advance function is invoked from `labor-system.ts`, `finance-system.ts`, `scheduler/index.ts → automation.ts`, or `agronomy.ts`. The integration failure is concentrated at the **agent contract** and a handful of **state-machine seams**:

1. A text-protocol model is shown tool names but **no argument schemas**, and 96% of tools use untyped, unvalidated fallback schemas (`02-tool-call-wiring-gaps.md`, F-01/F-02).
2. The reflection phase is folded into the following morning and consumes that morning's budget (`02`, F-04).
3. Worker delegation has a concrete state-loss bug, a queue path that erases delegated operators, and an invariant conflict on vague instructions (`03-delegation-and-worker-operations.md`).
4. The "canonical survivalist" and "oracle partial" drivers are the *same script*, so the oracle-advantage calibration check can never pass (`04-year-profitability-blockers.md`, P-03).
5. 264 exported functions are accepted as unreferenced by the dead-code ratchet, including many that `lat.md` documents as implemented farming behavior (`05-dead-and-duplicate-code.md`, C-01).

An agent can, in principle, execute a full year through `farmbench season` — `season/attempt.ts:471-484` loops `runProviderDay` until the horizon. It cannot do so through the default `farmbench run` (a no-op), and the realistic success of any model is currently undermined by items 1–2 and the profitability blockers in `04`.

## Documents

| File | Contents |
|---|---|
| `01-integration-wiring-map.md` | How the documented systems actually compose at runtime; which systems run each tick, which are opt-in/tool-only, and where the agent path enters. |
| `02-tool-call-wiring-gaps.md` | F-01…F-10: tool discovery, schemas, phases/budgets, guards, parser, placeholder. Each with evidence, impact, concrete fix, lat.md references. |
| `03-delegation-and-worker-operations.md` | D-01…D-09: hire → delegate → verify → settle loop, state-loss bug, duplicate scorers, dead statuses. |
| `04-year-profitability-blockers.md` | P-01…P-09: no-op default driver, script narrowness, oracle alias, uncalibrated economics, payable wall, anti-exploit constraints. |
| `05-dead-and-duplicate-code.md` | C-01…C-11: unused-export baseline, intentional-unwired markers, overlapping implementations, no-op comments. |
| `06-remediation-roadmap.md` | P0/P1/P2 fix order, acceptance checks, and the lat.md docs each fix must update. |

## Severity summary

| ID | Severity | One-line finding |
|---|---|---|
| F-01 | Critical | Tool signatures never rendered; text models see names only |
| F-02 | Critical | 343/357 tools have untyped, non-validated fallback schemas |
| F-04 | High | Reflection steals the following morning's rounds |
| F-03 | High | Night phase has zero agent rounds; 149 "night" tools are day-only |
| F-05 | High | Six livestock tools advertised but prerequisite-rejected |
| F-06 | High | Injury blocks harvest/spray/bin_entry/livestock with no delegation hint |
| D-01 | High | `advanceDelegationNight` discards standing-duty results |
| D-02 | High | Delegated operator erased by queue/activation paths |
| D-03 | High | Vague-task hours violate a Night invariant |
| P-03 | High | `oracle_partial` == `survivalist`; oracle-advantage gate unsatisfiable |
| P-01/P-02 | High | Default run is no-op; shipped "profitable" driver is one field |
| C-01 | Medium | 264 accepted unused exports, many documented as features |
| C-03 | Medium | Three instruction scorers / three worker quality metrics |

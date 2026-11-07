# Core Primitives

The core folder contains small deterministic utilities shared across catalogs and the engine. It has no dependency on engine, runner, provider, or tool code; its functions define stable formats and numeric behavior that higher layers rely on.

| File                           | Implemented feature                                                                              |
| ------------------------------ | ------------------------------------------------------------------------------------------------ |
| [calendar.ts](./calendar.ts)   | Fixed March-to-February crop-year conversion, seasons, weekdays, and daylight estimates.         |
| [canonical.ts](./canonical.ts) | Strict canonical JSON encoding and version-domain-separated state hashing.                       |
| [errors.ts](./errors.ts)       | Stable protocol error codes, messages, and typed error classes.                                  |
| [ids.ts](./ids.ts)             | Branded run-local IDs with canonical creation and parsing.                                       |
| [money.ts](./money.ts)         | Safe-integer cents, overflow checks, rational half-even rounding, allocation, and formatting.    |
| [numerics.ts](./numerics.ts)   | Finite-number validation, half-even rounding, and compensated summation.                         |
| [rng.ts](./rng.ts)             | Stateless seed/stream-addressed draws and normal, Poisson, gamma, beta, and other distributions. |
| [units.ts](./units.ts)         | Farm unit conversions and safe scaled-integer boundaries.                                        |

## Plan alignment and progress

These modules implement M1 in [Plan 18](../../../plans/18-programming-todo-plan.md), numeric and error contracts in [Plan 17 §§1 and 4.2–4.4](../../../plans/17-implementation-spec.md), and the frozen units, rounding, clock, RNG, and ID rules in [Plan 24 §§1–3](../../../plans/24-canonical-spec.md). They are shared foundations; changes can affect replay hashes and all dependent simulation systems.

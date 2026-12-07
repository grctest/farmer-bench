# Stage 6 - Dating

Does information-date arithmetic make result staleness explicit to the agent?

**Verdict: Fully functional (explicit, though on a separate calendar basis).**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | `get_soil_report` returns dates and age |
| Reachable | yes | observe tool |
| Executed | yes | `ageDays: soilTestAgeDays(test, state.clock)` (`src/farmbench/tools/registry/observe.ts:987`) |
| Effective | yes | agent sees `sampledAt`, `availableAt`, `ageDays`, `validityWindowDays` |
| Observable | yes | `observe.ts:985-987`, `:1022-1027`, `:1069-1070` |
| Settled/durable | yes | derived from persisted dates |
| Repeatable | yes | pure day arithmetic |

## Trace

- `soilTestAgeDays` = current absolute day - sampled absolute day (`src/farmbench/engine/soil-test.ts:464-472`).
- `get_soil_report` publishes `sampledAt`, `availableAt`, `ageDays`, `validityWindowDays` with a "provisional guidance; age is reported without expiry enforcement" status (`observe.ts:1022-1027`), and `turnaroundLimitations` (`:1069-1070`).
- Docs: `lat.md/information-programs.md:61` explicitly notes soil-test timing is a separate seam outside `infoNotExpired`, and `lat.md/precision-agronomy.md:25` covers the half-life.
- Evidence class: source-verified.

## What works

Staleness is explicit and dated; the agent can compare `availableAt` to `ageDays`. The separate calendar basis is documented, not accidental.

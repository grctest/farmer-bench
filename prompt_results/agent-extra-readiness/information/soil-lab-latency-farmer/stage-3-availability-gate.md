# Stage 3 - Availability gate

Does `soilTestResultAvailable` withhold the result until the availability day?

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | `get_soil_report` (`src/farmbench/tools/registry/observe.ts:902`) |
| Reachable | yes | observes registered tool |
| Executed | yes | `resultAvailable = soilTestResultAvailable(test, state.clock)` (`observe.ts:944`) |
| Effective | yes | composites, IDW and nitrate credit are only added under `resultAvailable` (`observe.ts:1028-1061`) |
| Observable | yes | `status: 'complete' | 'pending'` (`observe.ts:977`) |
| Settled/durable | yes | compares absolute run days (`soil-test.ts:440-448`) |
| Repeatable | yes | pure date comparison |

## Trace

- Core gate: `toAbsoluteRunDay(clock) >= toAbsoluteRunDay(record.availableAt)` (`soil-test.ts:440-448`).
- Consumers that gate on it: `get_soil_report` (`observe.ts:944`), `get_field_status` MRTN (`observe.ts:756`), `soil_test` result echo (`field-work.ts:1242`), fertilizer work orders (`src/farmbench/tools/registry-work-orders.ts:1269`, `:1441`), lime VRA (`registry-work-order-lime.ts:320`), VRA apply (`observability-variable-rate.ts:176`), zone detail (`observability.ts:509`, `:1232`), w3 reads (`w3-read-tools.ts:299`), and Night settlement (`soil-test.ts:541`).
- Docs: `lat.md/precision-agronomy.md:23-25`.
- Evidence class: source-verified.

## What works

Every consumer found by `rg 'soilTestResultAvailable'` in `src/farmbench` gates on the availability day. The helper itself is a pure predicate; the callers enforce it.

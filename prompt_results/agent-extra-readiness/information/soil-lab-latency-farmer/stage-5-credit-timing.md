# Stage 5 - Credit timing

Is `soilTestNitrateCredit` applied only after the result is available?

**Verdict: Fully functional (callers gate it).**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | `get_soil_report`, `soil_test`, MRTN band, work orders |
| Reachable | yes | observes and field-work tools |
| Executed | yes | `soilTestNitrateCredit(...)` at gated call sites |
| Effective | yes | returns null for invalid analytes or missing composites (`src/farmbench/engine/soil-test.ts:484-525`) |
| Observable | yes | `nitrateCredit` block only under `resultAvailable` (`src/farmbench/tools/registry/observe.ts:1038-1058`) |
| Settled/durable | yes | settlement stamped once (`soil-test.ts:557-563`) |
| Repeatable | yes | 30-day half-life under active growth (`soil-test.ts:514-517`) |

## Trace

- `soilTestNitrateCredit` is a pure helper and does not itself check availability (`soil-test.ts:484`).
- Callers that gate on availability: `get_soil_report` (`observe.ts:949`), MRTN band (`observe.ts:755-771`), `soil_test` (`field-work.ts:1243-1250`), fertilizer work orders (`registry-work-orders.ts:1440-1452`), Night settlement (`soil-test.ts:540-541`).
- Invalid analytes yield `null` rather than a fabricated credit (`soil-test.ts:489-496`).
- Docs: `lat.md/precision-agronomy.md:25`.
- Evidence class: source-verified.

## What works

No ungated credit consumer was found. The credential is withheld until the availability day and invalid sampling voids nitrate entirely.

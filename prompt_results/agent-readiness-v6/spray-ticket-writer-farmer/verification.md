# Verification

## Basis

- **Seed / ruleset / opening / horizon:** standard ruleset, default opening, 365-day horizon. The prompt's example `--seed 1` was **not** probed: no dispatcher probe was authorized, so no runtime claim is made.
- **Docs:** all non-test `lat.md` (structural pass), targeted sections listed in the prompt; root `README.md`, `CHANGELOG.md`. `plans/`/`deferred/` not read.
- **Source:** `engine/spray-ticket-terms.ts` (full), `engine/crop-operations.ts` spray settlement, `engine/scheduler/index.ts` stop rule, `tools/registry-work-orders.ts#createSprayWorkOrder`, `tools/registry/field-work.ts` spray entry, `tools/work-order-planning.ts` legal context, `engine/compliance.ts` stop-breach recorder, `engine/labour-management.ts` audit lift.
- **Not run:** `bun test`, full check chain, live provider, dispatcher probe, `lat check`.

## Evidence classes

| Claim | Class |
|---|---|
| Tool schemas, aliases, phases | source-verified |
| Ticket parse/persist and drift/stop consumers | source-verified |
| Read-back validation gap | source-verified |
| Dead rework helper | source-verified |
| Prior T-01..T-04 status | historical, re-checked |
| Profitability / terminal state | not verifiable without an authorized run |

## Limits

Source-only: defects can be established, runtime success cannot. One seed would not establish persona profitability.

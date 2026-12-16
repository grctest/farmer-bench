# Verification

## Basis

- **Seed / ruleset / opening / horizon:** standard ruleset, default opening, 365-day horizon. The prompt's example `--seed 1` was not probed because no dispatcher probe was authorized.
- **Docs:** all non-test `lat.md` (structural pass), targeted sections named in the prompt; root `README.md`, `CHANGELOG.md`. `plans/`/`deferred/` not read.
- **Source:** `engine/field-history.ts` (acceptance, diversity, zone merge/factors), `engine/crop-plan.ts` (record/latest), `tools/registry/field-work.ts` crop-plan handler, `engine/agronomy.ts` management-quality assembly, `engine/crop-quality.ts` refined rotation factor, `engine/crop-zone-commit.ts` history merge, `tools/registry-work-order-planting.ts` accept gate, `engine/yield.ts` continuous corn.
- **Not run:** `bun test`, full check chain, live provider, dispatcher probe, `lat check`.

## Evidence classes

| Claim | Class |
|---|---|
| Tool schemas, aliases, phases | source-verified |
| History bounds and merge behavior | source-verified |
| Acceptance default-advisory, diversity dead, double penalty | source-verified |
| `amend` forwarding gap | source-verified |
| Prior R-01/R-02/R-05 status | historical, re-checked |
| Profitability / terminal state | not verifiable without an authorized run |

## Limits

Source-only: defects can be established, runtime success cannot. One seed would not establish persona profitability.

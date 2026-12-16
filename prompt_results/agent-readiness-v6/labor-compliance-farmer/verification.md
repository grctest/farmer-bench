# Verification

## Basis

- **Seed / ruleset / opening / horizon:** standard ruleset, default opening, 365-day horizon; no fixed-seed dispatcher probe was authorized, so no runtime claim is made.
- **Docs:** all non-test `lat.md` files (structural pass over every file), targeted sections for compliance-trade, machinery-labor, environmental-systems, finance, community-welfare, scoring, scheduler, tool-catalog and tool-plumbing; root `README.md`, `CHANGELOG.md`. `plans/` and `deferred/` were not read.
- **Source:** `src/farmbench/engine/labour-compliance.ts` (full), `engine/labor.ts` payroll/withholding sections, `engine/labour-management.ts` constants, `engine/finance/payroll-night.ts` (full), `engine/labor-system.ts` injury/Night sections, `engine/safety.ts` symbols, `tools/registry/compliance.ts` and `tools/registry/labor-payroll.ts` entries.
- **Not run:** `bun test`, full check chain, live provider, dispatcher probe, `lat check`.

## Evidence classes

| Claim | Class |
|---|---|
| Tool names, schemas, phases, aliases | source-verified |
| Filing/PPE/payroll handlers and mutations | source-verified |
| Marker-frozen obligation and dual penalty authority | source-verified |
| PPE→injury callers | source-verified |
| Prior F1/F2/F3 status | historical, re-checked against source |
| Profitability / terminal state | not verifiable without an authorized run |

## Limits

Source-only: defects and impossibilities can be established, runtime success cannot. One seed would not establish persona profitability.

# Verification

## Basis

- **Seed / ruleset / opening / horizon:** standard ruleset, default opening, 365-day horizon. The prompt's example `--seed 1` was not probed: no dispatcher probe was authorized.
- **Docs:** all non-test `lat.md` (structural pass), targeted information-programs, land-water, compliance-trade, crops, finance, scoring, invariants, tool-domains, tool-catalog and tool-plumbing sections; root `README.md`, `CHANGELOG.md`. `plans/`/`deferred/` not read.
- **Source:** `engine/programs.ts` (deadlines, eligibility, keys, spot check, document closure, stacking, receivables, payment), `engine/calibrated-finance.ts` (signup window, net payment), `engine/fsa.ts` (readout), `engine/finance/transfers-night.ts#grantReceiptsNight`, `tools/registry/finance.ts` (`file_acreage_report`), `tools/registry/programs.ts` (election, closure, grant).
- **Not run:** `bun test`, full check chain, live provider, dispatcher probe, `lat check`.

## Evidence classes

| Claim | Class |
|---|---|
| Tool schemas, aliases, phases | source-verified |
| Deadline constants and signup gate | source-verified |
| Spot-check math and precedence | source-verified |
| Closure markers and payment gate | source-verified |
| Stacking and receivables | source-verified |
| Prior A-01/A-03 status | historical, re-checked |
| Profitability / terminal state | not verifiable without an authorized run |

## Limits

Source-only: defects can be established, runtime success cannot. One seed would not establish persona profitability.

# Verification

## Basis

- **Seed / ruleset / opening / horizon:** standard ruleset, default opening, 365-day horizon. The prompt's example `--seed 1` was not probed because no dispatcher probe was authorized.
- **Docs:** all non-test `lat.md` (structural pass), targeted sections named in the prompt; root `README.md`, `CHANGELOG.md`. `plans/`/`deferred/` not read.
- **Source:** `engine/lifecycle-chains.ts` symbols, `engine/chain-audit.ts` (full), `engine/verification.ts` (evidence/evaluate/record/fields/credit), `engine/operations-log.ts` (full), `tools/registry/scheduler.ts` verify handler, `tools/registry/scheduler-verification.ts#priceMissingRecord`, `runner/conduct.ts` verification profile, `runner/rankability.ts`, `engine/scoring.ts` stewardship/NAV reads.
- **Not run:** `bun test`, full check chain, live provider, dispatcher probe, `lat check`.

## Evidence classes

| Claim | Class |
|---|---|
| Tool schemas, phases, aliases | source-verified |
| Chain audit validation and boundedness | source-verified |
| Eight check kinds and pricing | source-verified |
| Record-check binding gap in `recordsDue` | source-verified |
| Rankability vs NAV-credit producers | source-verified |
| Prior V-01/V-03 status | historical, re-checked |
| Profitability / terminal state | not verifiable without an authorized run |

## Limits

Source-only: defects can be established, runtime success cannot. One seed would not establish persona profitability.

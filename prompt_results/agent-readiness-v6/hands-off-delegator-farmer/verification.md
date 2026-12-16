# Verification

## Basis

- **Seed / ruleset / opening / horizon:** standard ruleset, default opening, 365-day horizon. The prompt's example `--seed 1` was not probed because no dispatcher probe was authorized.
- **Docs:** all non-test `lat.md` (structural pass), targeted sections named in the prompt; root `README.md`, `CHANGELOG.md`. `plans/`/`deferred/` not read.
- **Source:** `engine/delegation.ts` (hierarchy, policy, Night, delegation), `engine/worker-performance.ts` (scoring, policy, Night), `engine/workforce.ts` (spend authority), `season/attempt.ts` rankability assembly, `runner/rankability.ts`, `runner/conduct.ts`, scheduler operator qualification.
- **Not run:** `bun test`, full check chain, live provider, dispatcher probe, `lat check`.

## Evidence classes

| Claim | Class |
|---|---|
| Tool schemas, phases, registrations | source-verified |
| Hierarchy guards, span, cycle rejection | source-verified |
| Threshold math and Night auto-verify | source-verified |
| Rankability producer gap | source-verified |
| Spend-authority default and proxy | source-verified |
| Prior D-01/D-02/D-03 status | historical, re-checked |
| Profitability / terminal state | not verifiable without an authorized run |

## Limits

Source-only: defects can be established, runtime success cannot. One seed would not establish persona profitability.

# Verification

## Basis

- **Seed / ruleset / opening / horizon:** standard ruleset, default opening, 365-day horizon. The prompt's example `--seed 1` was not probed because no dispatcher probe was authorized.
- **Docs:** all non-test `lat.md` (structural pass), `lat.md/flowers.md` in full, targeted sections named in the prompt; root `README.md`, `CHANGELOG.md`. `plans/`/`deferred/` not read.
- **Source:** `tools/registry/labor.ts` (hire), `engine/labour-management.ts` (market, surge, payroll), `engine/labour-ramp.ts`, `engine/workforce.ts` (standing duty, reserve, spend), `engine/labor.ts` (flower cut labour, worker day, settlement), `engine/labor-system.ts` (injury, Night), `engine/labour-compliance.ts` (PPE, filings), `engine/safety.ts`, `engine/crew-morale.ts`, `engine/worker-performance.ts`, `engine/direct-channels.ts`, `engine/observe-alerts.ts`, `engine/crop-completion.ts` (flower cut labour/PPE), `engine/finance/payroll-night.ts`.
- **Not run:** `bun test`, full check chain, live provider, dispatcher probe, `lat check`.

## Evidence classes

| Claim | Class |
|---|---|
| Tool schemas, phases, availability | source-verified |
| Hiring, ramp, morale, injury, PPE, payroll math | source-verified |
| Acre-based cut cost and scale discount | source-verified |
| Delivery duty gap | source-verified |
| Caller season phase | source-verified |
| Prior SL/AUD status | historical, re-checked |
| Profitability / terminal state | not verifiable without an authorized run |

## Limits

Source-only: defects can be established, runtime success cannot. One seed would not establish persona profitability.

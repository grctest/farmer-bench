# Verification

## Basis

- **Seed / ruleset / opening / horizon:** standard ruleset, default opening, 365-day horizon. The prompt's example `--seed 1` was not probed because no dispatcher probe was authorized.
- **Docs:** all non-test `lat.md` (structural pass), `lat.md/flowers.md` in full, targeted sections named in the prompt; root `README.md`, `CHANGELOG.md`. `plans/`/`deferred/` not read.
- **Source:** `engine/transplants.ts` (incl. flower ids), `engine/protected-cultivation.ts`, `engine/greenhouse-climate.ts`, `engine/agronomy.ts` (pollination, frost, yield), `engine/agronomy-field-weather.ts`, `engine/crop-completion-harvest.ts`, `engine/bees.ts` (flower pollination, hive factors), `engine/flower-quality.ts`, `engine/flower-contract.ts`, `engine/postharvest.ts`, `engine/specialty-contracts.ts`, `engine/marketing-contracts.ts`, `tools/registry/markets-specialty.ts`, `tools/registry/market-channels.ts`, `engine/state/nav.ts`.
- **Not run:** `bun test`, full check chain, live provider, dispatcher probe, `lat check`.

## Evidence classes

| Claim | Class |
|---|---|
| Tool schemas, phases, registrations | source-verified |
| Transplant, protection, climate, irrigation, pollination callers | source-verified |
| Premium grade and florist programme paths | source-verified |
| Flower NAV and holding gaps | source-verified |
| Prior HI/AUD status | historical, re-checked |
| Payback / terminal state | not verifiable without an authorized run |

## Limits

Source-only: defects can be established, runtime success cannot. One seed would not establish persona profitability.

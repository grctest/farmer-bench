# Verification

## Basis

- **Seed / ruleset / opening / horizon:** standard ruleset, default opening, 365-day horizon. The prompt's example `--seed 1` was not probed: no dispatcher probe was authorized.
- **Docs:** all non-test `lat.md` (structural pass), targeted machinery-labor, scheduler, community-welfare, environmental-systems, finance, scoring, invariants, tool-domains, tool-catalog and tool-plumbing sections; root `README.md`, `CHANGELOG.md`. `plans/`/`deferred/` not read.
- **Source:** `tools/registry/labor.ts` hire/reserve/emergency handlers, `engine/labour-management.ts` market/reserve functions, `engine/labour-ramp.ts`, `engine/crew-morale.ts`, `engine/labor.ts` worker day/settlement, `engine/labor-system.ts` Night passes, `engine/finance/payroll-night.ts`, `engine/worker-performance.ts`.
- **Not run:** `bun test`, full check chain, live provider, dispatcher probe, `lat check`.

## Evidence classes

| Claim | Class |
|---|---|
| Tool schemas, phases, availability | source-verified |
| Seeded pool, surge, ramp, morale, payroll math | source-verified |
| Caller-controlled reliability/no-show and season phase | source-verified |
| Night emergency caller settlement gap | source-verified |
| Prior H-01/H-02/H-03 status | historical, re-checked |
| Profitability / terminal state | not verifiable without an authorized run |

## Limits

Source-only: defects can be established, runtime success cannot. One seed would not establish persona profitability.

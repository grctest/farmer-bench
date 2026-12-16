# Verification

## Basis

- **Seed / ruleset / opening / horizon:** standard ruleset, default opening, 365-day horizon. The prompt's example `--seed 1` was not probed because no dispatcher probe was authorized.
- **Docs:** all non-test `lat.md` (structural pass), targeted livestock-systems, livestock, nutrient-herd-detail, community-welfare, finance, scoring, invariants, tool-domains, tool-catalog and tool-plumbing sections; root `README.md`, `CHANGELOG.md`. `plans/`/`deferred/` not read.
- **Source:** `engine/livestock-breeding.ts` (waves/gestation/loss), `tools/livestock/registry-livestock-husbandry.ts` (breed/assist), `engine/livestock-ration.ts` (conception/dystocia), `engine/livestock-tick.ts` (calving, dystocia, mortality), `engine/livestock-nutrition.ts` (colostrum/minerals), `engine/livestock-reserves.ts#dailyMortality`, `engine/livestock-sale-gate.ts`, `tools/livestock/registry-livestock-followups.ts` (wean), `engine/livestock.ts` (stub, scheduled sweep).
- **Not run:** `bun test`, full check chain, live provider, dispatcher probe, `lat check`.

## Evidence classes

| Claim | Class |
|---|---|
| Tool schemas, actions, phases | source-verified |
| Breeding/gestation/loss/dystocia/colostrum math and callers | source-verified |
| Sale-gate outlets | source-verified |
| Mortality stub status | source-verified, prior C-01 historical |
| Profitability / terminal state | not verifiable without an authorized run |

## Limits

Source-only: defects can be established, runtime success cannot. One seed would not establish persona profitability.

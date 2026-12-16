# Verification

## Basis

- **Seed / ruleset / opening / horizon:** standard ruleset, default opening, 365-day horizon. No fixed-seed dispatcher probe was authorized, so no runtime claim is made.
- **Docs:** all non-test `lat.md` (structural pass), targeted compliance-trade (finance/certification authority), marketing-channels (specialty contracts), enterprise-economics (varieties), validity-evidence, runner-scripts; root `README.md`, `CHANGELOG.md`. `plans/`/`deferred/` not read.
- **Source:** `engine/specialty-contracts.ts` (SKU gate, isolation, refuge, fine), `engine/input-market.ts` (seed lot creation, `relicenseSeedLot`), `tools/registry/inputs.ts` (`relicense_seed`), `tools/registry-work-order-planting.ts` and `tools/registry-work-order-activation.ts` (saved-seed gates), `tools/registry/markets-specialty.ts` (isolation/seedLot), `engine/crop-completion.ts#seedLotExitGate`, `engine/state/foundation-seams.ts#SeedLotState`.
- **Not run:** `bun test`, full check chain, live provider, dispatcher probe, `lat check`.

## Evidence classes

| Claim | Class |
|---|---|
| Tool schemas, phases, registrations | source-verified |
| SKU/isolation/refuge gates | source-verified |
| Saved-seed fine paths and missing idempotency | source-verified |
| Missing seed-receipt writer (searched src and tests) | source-verified |
| No seed sale path | source-verified |
| Prior SP-01/02/03 status | historical, re-checked |
| Profitability / terminal state | not verifiable without an authorized run |

## Limits

Source-only: defects can be established, runtime success cannot. Arithmetic can prove an unreachable prerequisite, which is the case for SP-B; it cannot prove a dispatcher path succeeds.

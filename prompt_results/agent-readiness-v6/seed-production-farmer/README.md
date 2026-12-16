# Seed-production farmer — agent readiness audit (v6)

**Persona:** certified seed as the product. Seed-lot identity, purity gates, saved-seed licensing and relicensing must settle as real inventory and cash.
**Verdict: Not functional (technical).** The identity/purity gates and the saved-seed fine exist, but there is no conditioning or sale path that turns a seed lot into the product, and the relicensing recovery path can never succeed. Economic result: not established (source-only, no authorized probe).

## Audit basis

- Standard ruleset, default opening, 365-day horizon; no fixed-seed dispatcher probe was authorized.
- Docs: all non-test `lat.md` (structural pass), targeted compliance-trade (finance/certification authority), marketing-channels (specialty contracts), enterprise-economics (varieties), validity-evidence, runner-scripts; root `README.md`, `CHANGELOG.md`.
- Trace: seed order → `SeedLotState` → planting/activation gates (`isApprovedSeedSku`, `seedSkuGateMet`, `plantingBlocked`, `postStewardshipFine`) → `relicense_seed` → specialty settlement / inventory / NAV.

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and isolation | partially functional | [stage-1-identity-and-isolation.md](stage-1-identity-and-isolation.md) |
| 2 | Purity gates | fully functional | [stage-2-purity-gates.md](stage-2-purity-gates.md) |
| 3 | Saved seed | partially functional | [stage-3-saved-seed.md](stage-3-saved-seed.md) |
| 4 | Relicensing | not functional | [stage-4-relicensing.md](stage-4-relicensing.md) |
| 5 | Profit and recurrence | not functional | [stage-5-profit-and-recurrence.md](stage-5-profit-and-recurrence.md) |

## Findings

| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| SP-A | Critical | No conditioning or sale path for certified seed lots: `SeedLotState` is written only by seed orders and emergency replant, and no registered tool sells seed as the product | `src/farmbench/engine/input-market.ts` (seed lot creation, 855), `src/farmbench/tools/registry/markets-specialty.ts` (seedLot read at 212) |
| SP-B | High | `relicense_seed` can never succeed: its required `seed_receipt:<lotId>` application string has no writer in the source | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (541) |
| SP-C | High | The stewardship fine is posted by both planting and activation without a per-lot once key, so one lot can be fined twice (prior SP-01) | `src/farmbench/tools/registry-work-order-planting.ts` (1104), `src/farmbench/tools/registry-work-order-activation.ts` (657), `src/farmbench/engine/specialty-contracts.ts#postStewardshipFine` (633) |
| SP-D | High | `seedSkuGateMet` fails open when no programme id is supplied (prior SP-03) | `src/farmbench/engine/specialty-contracts.ts#seedSkuGateMet` (617) |
| SP-E | Low | Activation's saved-seed gate trusts caller booleans (`usedSavedTraitSeed`/`savedTraitSeed`) alongside the state-derived lot check | `src/farmbench/tools/registry-work-order-activation.ts` (635-645) |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

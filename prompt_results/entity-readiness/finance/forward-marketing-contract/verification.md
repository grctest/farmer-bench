# Verification and limits — forward marketing contract

## Checked

- `src/farmbench/engine/marketing-contracts.ts` (signing, pricing/basis/floor bounds, delivery settlement, shortfall, deferred payment, default markers), `src/farmbench/engine/market-sale-paths.ts` (re-exported settlement symbols), `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR`, `src/farmbench/engine/specialty-contracts.ts#contractSettlementCents`, `src/farmbench/tools/registry/markets.ts#sign_marketing_contract`, `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default`.
- Grep for `contract_buyback_lien` consumers (none).
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, standard opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt notes FWD-01..FWD-04 (cross-checked) |

## Confidence

High on FWD-A (orphan is a direct grep result); medium on FWD-B intent; low on economics.

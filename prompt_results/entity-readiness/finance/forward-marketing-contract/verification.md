# Verification record — forward marketing contract

## Scope performed

- Read all non-test `lat.md/*.md` plus root `README.md`/`CHANGELOG.md`; focus docs `finance.md`, `finance-night.md`, `information-programs.md`, `events-markets.md`, `enterprise-economics.md`, `marketing-channels.md`, `scoring.md`, `invariants.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`.
- Source verified: `engine/markets.ts`, `engine/market-system.ts`, `engine/market-sale-paths.ts`, `engine/marketing-contracts.ts`, `engine/specialty-contracts.ts`, `engine/timing-curves.ts`, `engine/lender.ts`, `engine/reputation.ts`, `engine/insurance-engine.ts`, `engine/options.ts`, `engine/negotiation.ts`, `engine/tick.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `tools/registry/markets.ts`, `tools/registry/quotes.ts`, `tools/registry/market-channels.ts`, `tools/registry/finance.ts`, `tools/registry/finance-credit.ts`, `tools/registry/advanced-systems.ts`, `tools/tool-codes.ts`.

## Not performed

- No `bun test`, no full check chain, no live provider, no dispatcher probe, no `lat` semantic search (no key). Source reading/grep only. No **runtime-probed** claim.

## Evidence ledger

| Class | Use |
|---|---|
| S | All stage traces and FWD-01…04 |
| CA | Night ordering, invariant hub, settlement-band and appeal descriptions from design docs |
| R | 0 |
| H | 0 for status |

## Symbol status

| Cited symbol | Status |
|---|---|
| `ForwardMarketingContract` / statuses | `markets.ts:149-187` (S) |
| `contractSettlementCents` | `specialty-contracts.ts:169`, live in specialty path only (S) |
| `CONTRACT_FALLBACK_FACTOR = 0.8` | `timing-curves.ts:1036`, re-exported `market-sale-paths.ts:99` (S) |
| `contractSettlementMode` | `timing-curves.ts:1024-1062` (S) |
| `COUNTERPARTY`, `recordDefaultReputation` | `reputation.ts:18,255`, called from `marketing-contracts.ts:941,1281` (S) |
| `lienSaleGuard`, `SALE_REQUIRES_LIEN_RELEASE` | `lender.ts:661,679`, 16 live call sites (S) |
| `get_contract_terms`, `get_contract_settlement` | `quotes.ts:639,685` (S) |

## Conclusion

Technical support: **Partially functional**. Economic viability: **Not verifiable (source-only)**. Findings FWD-01/02/03 are source-proven disclosure/deadline defects; FWD-04 is a stale citation with all symbols live. No runtime success is claimed.

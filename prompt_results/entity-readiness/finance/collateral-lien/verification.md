# Verification record — collateral and lien

## Scope performed

- Read all non-test `lat.md/*.md` plus root `README.md`/`CHANGELOG.md`; focus docs `finance.md`, `finance-night.md`, `information-programs.md`, `events-markets.md`, `enterprise-economics.md`, `marketing-channels.md`, `scoring.md`, `invariants.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`.
- Source verified: `engine/lender.ts`, `engine/reputation.ts`, `engine/market-system.ts`, `engine/markets.ts`, `engine/insurance-engine.ts`, `engine/options.ts`, `engine/negotiation.ts`, `engine/tick.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/credit.ts`, `tools/registry/finance.ts`, `tools/registry/finance-credit.ts`, `tools/registry/schema-extras.ts`, `tools/input-schema-fallbacks.ts`, `tools/tool-codes.ts`, `tools/registry/markets.ts` and the other 14 lien call-site files enumerated in stage 03.

## Not performed

- No `bun test`, no full check chain, no live provider, no dispatcher probe, no `lat` semantic search. All claims S/CA, none R.

## Evidence ledger

| Class | Use |
|---|---|
| S | All wiring, alias, schema and call-site enumeration; LIEN-01/02 |
| CA | Night ordering, LC-16 lien-agnostic scoring, invariant hub |
| R | 0 |
| H | 0 |

## Symbol status

| Cited symbol | Status |
|---|---|
| `LENDER_COVENANTS`, `COVENANT_THRESHOLDS`, `COVENANT_CHECK_DAY`, `GUARANTEE_FEE_BPS` | `lender.ts:66,80,88,983` (S) |
| `lienSaleGuard`, `SALE_REQUIRES_LIEN_RELEASE` | `lender.ts:661,679`; 16 live call sites (S) |
| `record_collateral_pledge`, `record_lien_release` | `finance-credit.ts:1168,1180`, forwarders live (S) |
| Schema aliases | partial — LIEN-01 (S) |
| `COUNTERPARTY`, `reputationPriceMultiplier`, `reputationTermsMultiplier`, `reputationServiceFeeMultiplier`, `recordDefaultReputation` | `reputation.ts:18,106,112,124,255` (S) |
| `runTick`, `postLedgerEntry`, `computeNav`, `assertStateInvariants` | present/live (S) |

## Conclusion

Technical support: **Partially functional**. Economic viability: **Not verifiable (source-only)**. LIEN-01 is a source-proven schema-parity defect; LIEN-02 is a disclosure ambiguity; LIEN-03 documents the verified sale-outlet enumeration. No runtime success claimed.

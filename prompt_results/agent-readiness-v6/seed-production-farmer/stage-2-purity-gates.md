# Stage 2 — Purity gates

**Verdict: fully functional.** Isolation distance and refuge share are published, enforced at the specialty outlet, and a breach blocks or downgrades the lot.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | isolation metadata in channel/contract reads; refuge metadata at `input-market.ts:1157` | source-verified |
| Reachable | pass | an IP contract and a deliverable lot | source-verified |
| Executed | pass | `IP_ISOLATION_REQUIRED_M` (50) and `REFUGE_REQUIRED_PCT` (0.2) consumed by the specialty path (`markets-specialty.ts:339,737-747`) | source-verified |
| Effective | pass | distance below the minimum blocks; failed-lot pricing applies on a breached identity (`settledLotPriceCents`/IP settlement) | source-verified |
| Observable | pass | isolation requirement and block reason returned | source-verified |
| Settled/durable | pass | lot identity persisted; no cash on refusal | source-verified |

## Trace

- Engine: `IP_ISOLATION_REQUIRED_M` (`specialty-contracts.ts:301`), `REFUGE_REQUIRED_PCT` (408), `identityPreservedSettlementCents`, `cleanoutComplete`.
- Tools: `specialtyMarketToolEntries` (`markets-specialty.ts`).
- Persisted state: contract, lot identity, refuge evidence.
- Ledger/NAV: IP premium or failed-lot price at settlement.

## Notes

The gates are real values consumed by the live outlet rather than advisory constants. The seed-specific weakness is upstream (SP-A): the lot being settled is grain with seed provenance.

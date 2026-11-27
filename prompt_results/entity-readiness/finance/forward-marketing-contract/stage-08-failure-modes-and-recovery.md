# Stage 08 — Failure modes and recovery

**Verdict: Functional.**

## Evidence matrix

| Guard | Code / path | Behavior | Class |
|---|---|---|---|
| Insufficient cash / no crop | `markets.ts:373-388,417-427` | `VALIDATION_ERROR` / slot reason, state unchanged | S |
| Ineligible collateral / lien | `lender.ts#lienSaleGuard` call sites | `SALE_REQUIRES_LIEN_RELEASE`, no cash moved | S |
| Missed notice | `finance.ts:228-235` appeal deadline + `appeal_contract_default` | 30-day appeal path with evidence | S/CА |
| Covenant breach | `lender.ts#checkLenderCovenants`, `covenantsNight` | Breach marker and spread step-up, not an opaque failure | S/CA |
| Caller-forged price | `markets.ts:435-445` | `price`/`priceCents` rejected; basis/floor clamped in engine | S |
| Duplicate settlement | contract `status` transitions in `marketing-contracts.ts` | Settled/defaulted contracts filtered out of open-term reads (`quotes.ts:652-657`); settlement idempotent by status (CA) | S/CA |
| Blocked sale | enumerated lien call sites | Specific code plus `release_lien` enabling tool | S |

## Complete trace

- **Registry / availability**: codes registered in `tools/tool-codes.ts#TOOL_RESULT_CODES`; domain rejections mapped to `rejected` via `DOMAIN_REJECTION_CODES` (CA `tool-domains.md#Result codes`).
- **Handler / rollback**: early returns use unchanged state; no partial ledger write before a gate.
- **Night settlement**: default posts haircut and reputation, appeal restores — non-minting.
- **Observation / recovery**: every rejection names the correcting tool (`get_contract_terms`, `release_lien`, `appeal_contract_default`).
- **Evidence class**: S/CA; no runtime probe.

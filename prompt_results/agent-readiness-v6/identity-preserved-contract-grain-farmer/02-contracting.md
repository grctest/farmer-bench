# Stage 2 - Contracting

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `sign_specialty_contract` and `file_specialty_document` registered in `markets-specialty.ts` |
| Reachable | Pass - M/A/E, requires a published programme id |
| Executed | Pass (source) - handler validates programme and creates the contract record |
| Effective | Pass (source) - contract carries premium terms, obligations, required documents |
| Observable/recoverable | Pass - `enablingTool: sign_specialty_contract` for an unknown contract; `file_specialty_document` for missing documents |
| Settled/durable | Pass (source) - contract persisted in state |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Signing creates a real contract record with premium terms and obligations | `src/farmbench/tools/registry/markets-specialty.ts` (`sign_specialty_contract`, line 372) | SV |
| Document filing validates published document ids against the contract | `src/farmbench/tools/registry/markets-specialty.ts` (`file_specialty_document`, line 560) | SV |
| Programme id resolution is engine-owned | `src/farmbench/engine/specialty-contracts.ts#programmeIdForContract` | SV |
| Signed specialty deliveries surface as named deadlines | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (`specialty:delivery:<id>`, line 652) | SV |
| The legacy deadline helper has no caller | `src/farmbench/tools/registry/markets-specialty.ts#specialtyContractDeadlines` (line 102) | SV |

## Trace

- Tools: `sign_specialty_contract` (M/A/E), `file_specialty_document` (M/A/E).
- Availability: published programme in the certifications/specialty catalog; no existing duplicate contract for the same programme.
- Handler/engine mutation: appends contract to `programsState.applications` marker space and persists required-document rows.
- Scheduler/Night: `namedDeadlines` runs from the observation builder, not from the tool.
- Persisted state/invariants: contract id/status validated by program-state invariants.
- Observation/alert: delivery deadline with `settle_specialty_contract` as enabling tool.
- Ledger/NAV: signing fee if any posts once; premium at settlement.
- Rejection/recovery: duplicate signing rejected; missing document is recoverable by filing.

## Notes

`sign_marketing_contract` is the separate forward family and does not satisfy specialty identity gates. The dead `specialtyContractDeadlines` helper is now Low-severity drift because the deadline is published by `namedDeadlines`; see `F25-02`.

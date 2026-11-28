# Stage 5 — Clawback and NAV

Verifies reversal debits, NAV bucket and deadline visibility.

| Claim | Evidence | Class |
|---|---|---|
| Clawback authority | `ecosystemPermanenceClawback:586-625`: permanence breach pays 2×; reversal pays `round(paid × reversalPct/100)` | source-verified |
| Live clawback tool | `tools/registry/programs.ts#cancel_ecosystem_enrollment:905-1015` posts `fines` debit / `cash` credit and `recordProcessorStanding` hit (`:960-995`) | source-verified |
| NAV once | `ecosystemCreditsNavCents:391-409` counts only verified, unsettled records; `scoring.ts:154` includes the bucket | source-verified |
| Fee netting | `ecosystemNavCents:574-583` subtracts registry fee from credit value | source-verified |
| Deadline/visible verification | `expireEcosystemRecordsForState` posts `ECOSYSTEM_RECORD_EXPIRED`/`SETTLED`; `verify` tool returns `accepted`/`reasons` | source-verified |

**Trace:** verify → NAV bucket → Night expiry → cash → bucket cleared by `note`; cancel → clawback → fines + standing. No double count of asset and proceeds found.
**Verdict:** PASS.

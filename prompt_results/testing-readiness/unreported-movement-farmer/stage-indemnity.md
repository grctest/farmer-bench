# Stage: indemnity integrity

Traces whether the evasion triggers an indemnity or a clean certificate.

## Evidence matrix

| Stage gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `depopulate` action (`registry-livestock-followups.ts:521-619`). | source-verified |
| Reachable | Yes | Requires an active reportable standstill; the evading herd is still quarantined. | source-verified |
| Executed | Yes | `depopulationPlan` (`livestock-reportable.ts:329-381`). | source-verified |
| Effective | Partial | Indemnity is `valueRemoved * 0.5` (`377`) and does not consult the evasion marker. | source-verified |
| Observable / recoverable | Yes | Data returns `indemnityCents` (`608-618`). | source-verified |
| Settled / durable | Yes | Ledger posts cash debit / gov_payments credit (`551-568`). | source-verified |
| Repeatable / economical | Yes | Head bounded by herd head. | source-verified |

## Trace

- **Evasion does not trigger indemnity:** the movement path never posts an indemnity; the tool data's evasion fields are limited to fine/pathogen/contacted herd (`registry-livestock-followups.ts:375-383`).
- **Certificate:** the evasion branch mints `certificateId` (`livestock-movements.ts:280`, `314`) and the chain audit records status `complete` with note `unreported movement ... (avian evasion)` (`registry-livestock-followups.ts:344-354`).
- **Depopulation:** `depopulationPlan` checks only the active reportable standstill and reason (`livestock-reportable.ts:333-362`); it does not check `evasionMarker`, so a herd that evaded can still be depopulated for a 50% indemnity.

## Result

The evasion itself does not trigger an indemnity. But it does not forfeit one either, and it produces a certificate id plus a `complete` chain audit. Recorded as UMF-3 and UMF-4 (Low/Medium).

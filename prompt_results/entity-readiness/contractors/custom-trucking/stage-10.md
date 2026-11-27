# Stage 10 — Standing and reputation consequences

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| +2 honour / −3 cancel | `machinery.ts:2998-3011`; `coop-system.ts:528-557,1171-1198` | source-verified | Present |
| Updated score read on next booking | `machinery.ts:513-521`; `contractor-capacity.ts:423-437` | source-verified | Present |
| 0/50/100 → 0.8/1.0/1.2 | `contractor-capacity.ts:493` | source-verified | Present |
| Surfaced in status | `machinery.ts:1995-1997` | source-verified | Market read |

## Trace
`adjustReputation` bounds and stamps the score (`reputation.ts:199-239`). Booked trucking hires gain +2 at Night (`coop-system.ts:1194`); cancellation/expiry lose 3 (`528-557,914-962`). The next quote uses the persisted score (`machinery.ts:520`), published as `contractorScore` (`1995`). Reputation never changes price or cash.

## Verdict
**Functional** for reputation mechanics.

# Stage 10 — Standing and reputation consequences

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| +2 honour / −3 cancel | `machinery.ts:2998-3011`; `coop-system.ts:528-557,1171-1198` | source-verified | Present |
| Next booking reads updated score | `machinery.ts:513-521`; `contractor-capacity.ts:423-437` | source-verified | Present |
| 0/50/100 → 0.8/1.0/1.2 | `contractor-capacity.ts:493` | source-verified | Present |
| Surfaced in status | `machinery.ts:1995-1997` | source-verified | Market read |

## Trace
Tiling honours and cancellations use the same `adjustReputation` paths as other services (`machinery.ts:3008`; `coop-system.ts:528-557,1194`). The score feeds `contractorContext` on the next quote (`machinery.ts:520`) and is published by `get_contractor_market` (`1995`). Because the tiling rate is fixed, reputation changes only capacity, never price or cash (stage 5).

## Verdict
**Functional** for reputation mechanics.

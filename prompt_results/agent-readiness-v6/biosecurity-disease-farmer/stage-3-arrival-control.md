# Stage 3 - Arrival control (purchase, standstill, movement certificate)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `buy_livestock`, `manage_livestock {movement, movement_permit, movement_paperwork}` each registered once. |
| Reachable | pass | Requires cash, housing and (for resale) a valid certificate. |
| Executed | pass | `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` stamps an arrival hold; `src/farmbench/engine/livestock-movements.ts#appendHerdMovement` records the movement in the 256-record ring; `#issueMovementCertificate` persists a certificate with `evasionMarker`.
| Effective | pass | Resale before the standstill ends is blocked; unreported movement is detected and fined once (`postEvasionFine`, once-keyed by movement id - resolved BF-02). Certificates survive ring eviction (resolved BF-03).
| Observable / recoverable | pass | Movement-permit rejection names the standstill and the enabling tool; evasion notices appear in the inbox.
| Settled / durable | pass | Fines post once; movement records persist.
| Repeatable / economical | pass | Multiple purchases per season. |

## Trace

- Tools as above.
- Engine: `arrivalStandstill`, `appendHerdMovement`, `issueMovementCertificate`, `postEvasionFine`, `HERD_MOVEMENT_CAP`.
- Night caller: contact-spread notices.
- Persisted state: movement ring, certificates.
- Observation/alert: evasion and contact notices.
- Ledger/NAV: evasion fine.
- Exact symbols as above.

## Notes

No defect found; caller-supplied certificate data is not trusted as valid without engine state.

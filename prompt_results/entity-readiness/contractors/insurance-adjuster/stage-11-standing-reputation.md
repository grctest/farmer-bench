# Stage 11 — Standing and reputation

**Gate verdict: Fully functional** (standing-neutral by documented design).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Claim moves standing / reputation | No | No reputation call in the claim, appeal or non-crop paths. |
| Relationship is standing-neutral | Yes, documented | `INSURANCE_ADJUSTER_SERVICE.standingNeutral = true` (`insurance-engine.ts:66-89`); status description states it (`observe.ts:1194`). |
| Denial / returned payment has a live consequence | Partial | Notices + `APPEAL_DENIED` payload + `settledYear`; no reputation band change. |
| Claimed effect has a live caller | N/A | No cosmetic standing field is claimed to move. |

## Trace

- **Tool / schema:** `get_insurance_status`.
- **Handler:** observe closure.
- **Engine mutation:** none.
- **Scheduler / Night:** none.
- **Persisted state / invariants:** none.
- **Observation / alert:** descriptor and notices.
- **Ledger / NAV:** none.
- **Source symbols:** `INSURANCE_ADJUSTER_SERVICE`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

Flagged explicitly as required: the adjuster relationship is standing-neutral
by design. A denial's live consequences are the denial notice, the blocked
indemnity and the appeal route, not reputation.

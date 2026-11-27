# Stage 3: Arrival control

## Verdict

**Partially functional.** Arrival standstill and certificate identity are state-derived; the unreported HPAI evasion path intentionally permits a move and defers the fine to the sale gate.

## Public surface and trace

- **Public tool / action:** buy_livestock; manage_livestock action=movement|movement_permit|movement_paperwork
- **Exact schema / aliases:** certificateId/toPremisesId/counterpartyId/unreported; head must be positive integer <= herd head.
- **Registration & availability predicate:** manageLivestock entry (tools/livestock/livestock.ts:81).
- **Handler:** registry-livestock-followups.ts:163 issueMovementCertificate; :177 unreported alias.
- **Engine mutation:** issueMovementCertificate (livestock-movements.ts:224); appendHerdMovement (with HERD_MOVEMENT_CAP).
- **Scheduler / Night caller:** Evasion fine posted at sale gate, not at permit time.
- **Persisted state & invariants:** herd.movements with certificateId; extendedSystems.livestockEvasionFines once-only map.
- **Observation / alert:** certificateForHerd; EVASION_SPREAD notices to contacted herds (registry-livestock-followups.ts:295).
- **Ledger / NAV settlement:** postEvasionFine (livestock-sale-gate.ts:210) with 25,000-cent cap and once-only guard.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Aliases movement/movement_permit/movement_paperwork (source-verified). |
| Reachable | Certificate derived from state not caller (source-verified). |
| Executed | Permit handler live (source-verified). |
| Effective | Movement appended; evasion flagged (source-verified). |
| Observable | Contact-spread notices (source-verified). |
| Settled | Fine posted once at sale (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Unreported HPAI avian move returns allowed=true with evasion flag | source-verified | livestock-movements.ts:244-279 |
| Evasion fine 25,000c once-only and non-free sale | source-verified | livestock-sale-gate.ts:64, :210-259 |
| Movement head integer and <= herd.head validated | source-verified | livestock-movements.ts:291-311 |
| Arrival standstill and withdrawal gate certificate issue | source-verified | livestock-movements.ts:230-242 |

## Notes

No additional stage-specific notes.

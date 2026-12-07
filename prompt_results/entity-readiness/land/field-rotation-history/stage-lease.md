# Stage 3: Lease terms and renewal

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Notice day | `lease-engine.ts:38` re-export `LEASE_NOTICE_DAY` (=185, from constants) | source-verified |
| Installments | `lease-engine.ts:41` `LEASE_INSTALLMENT_DAYS = [1, 215]` | source-verified |
| Create lease | `lease-engine.ts:236` `createLeaseAgreement` (sets `noticeDay`/`renewalDay`) | source-verified |
| Split rent | `lease-engine.ts:306` `splitLeaseRent` uses installments | source-verified |
| Rent due today | `lease-engine.ts:415-435` installment-day helpers | source-verified |
| Flex rent | `lease-engine.ts:615` `flexLeaseRentCents` | source-verified |
| Crop share | `lease-engine.ts:503` `cropShareSettlement`, `:1141` `settleDueCropShare` | source-verified |
| Structure settlement | `lease-engine.ts:548` `leaseStructureSettlement` | source-verified |
| Renewal sweep | `lease-engine.ts:1392` `renewLeasesOnNoticeDay` | source-verified |
| Notice helpers | `leases.ts` via `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay`, used at `leases.ts:202-212` | source-verified |
| Renegotiation tool | `land-auctions.ts:602-654` `request_rent_renegotiation` → `renegotiateLeaseRent` (`lease-engine.ts:977`) | source-verified |
| Renegotiation expiry | `lease-engine.ts:1593,1644` `expireRentRenegotiations[ForState]`, live via `financial-lifecycle.ts:343` and `obligations-night.ts:341` | source-verified |

Missed notice is not a silent renewal: `renewLeasesOnNoticeDay` compares the
filed day against `LEASE_NOTICE_DAY` (`lease-engine.ts:1416`) and the missed
case is surfaced with a recurrence day; `request_rent_renegotiation` stores a
pending request with a 14-day deadline that `expireRentRenegotiations` enforces.

No stale-reference finding: every symbol named by the prompt exists and is live.
`leaseEarlyTerminationCents` (`:629`) and `leaseImprovementCompensationCents`
(`:656`) exist as documented helpers; their production callers were not traced
here (out of the single-entity scope; flagged in [verification.md](verification.md)).

Stage 3 verdict: **fully functional** (source-verified wiring; runtime not re-probed).

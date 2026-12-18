# Stage 5 — Reputation consequences, observation, alerts and recovery (gates: Observable and recoverable; Failure modes)

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose
state, prerequisites and the next enabling tool; rejection codes are specific and
non-destructive; retry and recovery paths work.
**Stakeholder stages covered:** §3.5 Reputation consequences; §3.6 Observation and alerts; §3.7 Failure modes and recovery.

## Evidence matrix

| Check | Exact source evidence | Class |
|---|---|---|
| Correct reputation key is written | `reputation.ts#recordCommunityReputation:444-458` writes `neighbour:<neighbourId>`; `community.ts#mirrorNeighbourReputation:771-786` mirrors the applied post-clamp delta after `recordNeighbourComplaint`; `registry/community.ts#mirrorNeighbourStanding:162-174` does the same for donations/trade/landlord/complaint-response | source-verified |
| Both stores stay in sync on complaints | `community.ts#recordNeighbourComplaint:825-838` computes `appliedDelta = after-before` and mirrors that exact delta, so a clamped complaint cannot desynchronize the graph | source-verified |
| Later reads use persisted standing | `get_reputation('neighbour:neighbour-town')` reads `neighbour.standing` (`registry/community.ts:437-465`); `get_community` reads `communityReport`; `getReputationScore` reads `state.reputation.counterparties` for all non-neighbour keys | source-verified |
| Observation discloses standing/geometry/history | `observe-views.ts#externalitiesView:2150-2184`: `community: communityObservationBlock(state)` and per-neighbour `id/kind/name/distanceKm/bearing/sensitiveCrop/standing/lastInteractionDay/donations/donationHistory` (last 8); `community.ts#communityObservationBlock:1501-1528` adds `averageStanding`, `band`, `complaintChain`, `intakeRemainingUnits` | source-verified |
| Next enabling tool is disclosed where an action is blocked | `community.ts#communityAlerts:1740-1764` names `respond_to_complaint`; `donationPreconditions` codes carry `enablingTool` (`get_community`, `delegate_work_order`, `end_phase`); `get_drift_risk:1966` names `spray_field`; `get_reputation` generic path uses `reputationBand`, `regulatorStandingView:492-515` names `file_report`/`get_reputation` | source-verified |
| Per-neighbour band / enabling tool missing from `buildObservation` | `observe.ts#Observation.externalities.neighbours:3233-3250` has `standing` but no `band` and no `enablingTool`; only the farm-wide `community.band` (average) is present. `get_community`/`get_reputation` do supply per-neighbour band | source-verified (Low drift) |
| **Bare neighbour id reports a fabricated neutral score** | `get_reputation('neighbour-town')` skips the `neighbour:` branch (`registry/community.ts:438-465`) and calls `getCounterpartyReputation(state,'neighbour-town')`; that key is never seeded (`scenario.ts:811-815` seeds only `neighbour:neighbour-town`) so `defaultCounterpartyReputation()` returns score 50 / `lastReason:'no history'` even after the town's real standing moves | source-verified (TWN-M2) |
| Missing counterparty key | `findNeighbour` returns undefined → `UNKNOWN_NEIGHBOUR` (`registry/community.ts:1400-1403`, `:892-894`, `:1176-1178`, `:1626-1627`); no state change | source-verified |
| Out-of-range standing | `adjustReputation` clamps via `#clampScore:528-535`; `adjustNeighbourStanding` clamps via `clampStanding:1174-1180`; `assertReputation`/`assertCommunity` reject out-of-range persisted values | source-verified |
| Blocked/low-standing sale | Town cannot use `trade_with_neighbour`: `TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']` → `INVALID_COUNTERPARTY` with `validKinds` and `get_community` (`:895-906`). Low standing would reduce price via `neighbourPriceCents:176-186` but is unreachable for town | source-verified |
| Missed lease notice | Lease notice seam is landlord-bound (`community.ts#negotiate_lease:1687-1767`, `rentRenegotiationDeadline`, Night `expireRentRenegotiationsForState`); it is a different counterparty, not a town interaction — out of scope by §5 | source-verified |
| Caller-forged band / price / amount | Donation and trade read `neighbour.standing`, catalog price and state clock; `ignoredArgs` echoes `feeCents` (`share_equipment:1214-1218`), caller wind (`get_drift_risk:1926-1932`), caller grade/price via `ignoredLotOutletArgs`; no caller band key is read | source-verified |
| Rejection codes specific and registered | `UNKNOWN_NEIGHBOUR`, `INVALID_COUNTERPARTY`, `NO_AUTHORITY`, `INTAKE_CAPACITY_EXCEEDED`, `DUPLICATE_DONATION`, `INSUFFICIENT_FUNDS`, `MACHINE_ON_LOAN`, `UNKNOWN_LOAN`, `NEIGHBOUR_MISMATCH` are in `tools/tool-codes.ts` and classified `rejected` by `toolStatusForCode` | source-verified |
| Recovery paths | `respond_to_complaint` consumes the record/notice and restores ≤12 standing at a priced cost (`:1778-1898`); `end_day` restores intake next Night; `return_equipment` closes a loan; `donate` can be retried after a capacity reset | source-verified |
| No recovery for the mint | `return_equipment` has no `LOAN_NOT_DUE` guard and no cycle cap, so the Critical TWN-C1 path has no guard/recovery | source-verified (TWN-C1) |

## Complete trace

- **Public tool/action + schema:** `get_reputation` (83), `get_community` (84), `file_complaint` (88), `respond_to_complaint` (90), `get_drift_risk` (91), all in community domain; `get_reputation` keys `counterpartyId`/`counterparty_id`/`id`.
- **Registration/availability:** `registry/community.ts#communityToolEntries`; read tools `phase:'*'`, mutations `M/A/E`; provider-visible, single registration.
- **Handler:** `reputation.ts#recordCommunityReputation`, `#adjustReputation`, `#regulatorStandingView`; `community.ts#recordNeighbourComplaint`, `#communityAlerts`, `#communityObservationBlock`; `registry/community.ts#get_reputation`, `#respond_to_complaint`.
- **Engine mutation:** both standing stores move together; complaint records are bounded to `MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR = 64` (`community.ts:603`); notices are stamped with stable ids.
- **Scheduler/Night caller:** `communityComplaintsNight → applyCommunityComplaintEvents` emits complaint notices that `communityAlerts` projects; `noticeDedupReport` is gated by `FARMBENCH_VALIDATE_SUMMARY` in `tick.ts#runTick:110-115`.
- **Persisted state/invariants:** `state.reputation.counterparties['neighbour:neighbour-town']`, `state.neighbours[].standing/complaints`, `state.notices`; invariants `assertReputation`, `assertCommunity`, `assertStandingReloadRoundTrip`, `assertStateInvariants`.
- **Observation/alert:** `buildObservation.externalities` (observe.ts:3197-3250; observe-views.ts:2147-2184); alerts `communityAlerts`; `get_community` status tool.
- **Ledger/NAV settlement:** complaint response posts a `repairs` debit via `applyCashLedger` (`registry/community.ts:1849-1855`); reputation score itself is not NAV-valued, but neighbour standing is priced in `scoring.ts#environmentalQualityBreakdown:629-653`.
- **Exact symbols:** `reputation.ts#recordCommunityReputation`, `#getCounterpartyReputation`, `#regulatorStandingView`; `community.ts#communityObservationBlock`, `#communityAlerts`, `#recordNeighbourComplaint`; `observe-views.ts#externalitiesView`; `registry/community.ts#get_reputation`, `#donationPreconditions`.
- **Evidence class:** source-verified; no runtime probe.

## Assessment

**Partially functional.** Reputation consequences are written to the correct
`neighbour:neighbour-town` key and mirrored into neighbour standing, later reads
use persisted state, observation discloses standing/distance/bearing/history and
complaint alerts name the next tool, and all enumerated rejection paths are
specific, registered and non-destructive. TWN-M2 makes a bare-id lookup silently
fabricate neutral standing, `buildObservation` omits the per-neighbour band and
enabling tool (Low), and TWN-C1 has no safe guard or recovery.

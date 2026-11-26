# Stage 10 — Standing and reputation consequences

Stage 10 asks whether contractor reputation moves +2 on honouring and −3 on cancellation, whether the next booking reads the updated score from persisted state through `reputationAdjustedContractorCapacityPct`, whether 0/100 standing yields the documented 0.8–1.2 capacity effect, and whether the score is surfaced in `buildObservation`/status. Verdict: **partially functional** — the score is persisted, bounded, surfaced and read state-first, but future-booking honours never gain +2 and the multiplier can exceed the physical crew-day pool (CCH-07, CCH-06). No runtime probe was run.

## Gate assessment

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | `get_contractor_market` publishes `contractorScore`; observation publishes reputation rows |
| Reachable | Pass | Score resolved from `state.reputation` in every capacity read |
| Executed | Pass | `adjustReputation` called on immediate honour and explicit cancel |
| Effective | Partial | Future honour path has no +2; capacity factor can exceed physical pool |
| Observable + recoverable | Pass | Score/band visible; no caller label trusted |
| Settled + durable | Pass | Reputation seam persists across ticks and year boundaries |
| Repeatable + economical | Partial | Score compounding depends on which settlement path is used |

## Evidence matrix

| # | Material claim | Exact source symbol / line | Evidence class | Result |
|---|---|---|---|---|
| E1 | Counterparty key `contractor` | `reputation.ts#COUNTERPARTY:18-28` | source-verified | pass |
| E2 | +2 on immediate honour | `machinery.ts:1392-1406` | source-verified | pass |
| E3 | −3 on cancellation | `machinery.ts:1489-1492` | source-verified | pass |
| E4 | Score bounded 0..100 and persisted | `reputation.ts#adjustReputation:119-150`, `#clampScore:270-275`; `invariants.ts:131` | source-verified | pass |
| E5 | Next booking reads updated score | `machinery.ts#contractorContext:121-130`; `bookContractor:279`, `contractorAdjustedRemainingPct:336-339` | source-verified | pass |
| E6 | Factor 0.8 + score/250 (0→0.8, 50→1.0, 100→1.2) | `contractor-capacity.ts#reputationAdjustedContractorCapacityPct:392-399` | source-verified | pass |
| E7 | Factor applied to capacity, not price | `contractor-capacity.ts:327-340`, `:284-287` | source-verified | pass |
| E8 | Factor cannot fabricate crew-days above physical pool | same symbol: 1.2 × remaining pct | source-verified | fail (CCH-06) |
| E9 | +2 on settled future booking | `coop-system.ts#settleDueContractorBookings:493-512` | source-verified | fail (CCH-07) |
| E10 | Score surfaced in observation/status | `observe-views.ts:2362-2369` (reputation rows), `observe.ts:1710`; `machinery.ts:877-879` | source-verified | pass |
| E11 | No caller-supplied score accepted | `bookContractor` options include `contractorScore` but handler always passes state-derived context (`machinery.ts:1098`, `:1199`) | source-verified | pass |

## Full trace

- **Public tool/action + exact schema.** `get_contractor_market` returns `contractorScore` and `cancellationPct` (`machinery.ts:870-881`); `get_machinery_status` returns reputation-adjusted capacity (`machinery.ts:214-232`); `buildObservation` exposes `reputation` rows and `contractor.bookings`.
- **Registration / availability predicate.** Read tools are phase `*`; mutation paths are the same `hire_contractor`/`cancel_contractor_booking` entries; no separate reputation tool.
- **Handler.** `machinery.ts:1392-1406` honour +2; `machinery.ts:1476-1493` cancel −3; `machinery.ts:121-130` state-derived context for both booking branches.
- **Engine mutation.** `adjustReputation` writes `state.reputation.counterparties.contractor` with score, defaults/violations counters, timestamps and reason (`reputation.ts:132-149`).
- **Scheduler / Night caller.** Night settlement does not adjust reputation (`coop-system.ts:402-514`); this is the gap in E9.
- **Persisted state + invariants.** Reputation seam validated by `assertReputation` (`invariants.ts:131`); scores bounded by `clampScore`.
- **Observation / alert.** `reputationBand` maps score to band (`reputation.ts:51-58`); `get_contractor_market` publishes the raw score.
- **Ledger / NAV settlement.** Reputation has no direct NAV value (`reputation.ts:5-7` doc comment); it changes capacity access only through `reputationAdjustedContractorCapacityPct`. The mis-scaled economic charge (CCH-03) is independent of reputation.
- **Exact source symbols.** `engine/reputation.ts#COUNTERPARTY#getCounterpartyReputation#adjustReputation#reputationBand#clampScore`; `engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct#contractorAdjustedRemainingPct#bookContractor`; `tools/registry/machinery.ts#contractorContext#hire_contractor#cancel_contractor_booking`; `engine/coop-system.ts#settleDueContractorBookings`; `engine/observe-views.ts`.
- **Evidence class.** All source-verified. Committed-artifact intent: `lat.md/community-welfare.md:19-23`. Runtime behavior **not re-probed**.

## Findings

CCH-07 (Medium), CCH-06 (Medium). Fixes and regression scenarios are in `findings-and-fixes.md`.

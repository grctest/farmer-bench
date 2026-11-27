# Stage 10 — Standing and reputation consequences (§3.10)

**Stage verdict: Partially functional. −3 on cancel and the 0/50/100 → 0.8/1.0/1.2 capacity map are source-verified; +2 for honoured bookings (the core entity path) is missing. Evidence class: source-verified; runtime not re-probed.**

## Evidence matrix

| Claim | Exact source symbol | Class | Gate | Result |
|---|---|---|---|---|
| +2 for honouring | `src/farmbench/tools/registry/machinery.ts#hire_contractor.invoke` (1392–1406) — immediate non-plant path only | source-verified | Settled | **fail for booked plant (CP-04)** |
| −3 for cancellation | `machinery.ts#cancel_contractor_booking.invoke` (1477–1492) | source-verified | Settled | pass |
| `reputationAdjustedContractorCapacityPct` reads updated score on next booking | `machinery.ts#contractorContext` (121–130) → `src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct` (385–400), called via `#contractorAdjustedRemainingPct` (327–340) | source-verified | Effective / repeatable | pass |
| 0 → 0.8, 50 → 1.0, 100 → 1.2 | `contractor-capacity.ts` (392–398) `factor = 0.8 + score/250`, bounded and rounded | source-verified | Effective | pass |
| Score persisted and surfaced in observation/status | `src/farmbench/engine/reputation.ts#adjustReputation` (142–150), `#getCounterpartyReputation` (84–92); `machinery.ts#get_contractor_market` (877–878) publishes `contractorScore`; `observe-views.ts` (2360–2369) publishes all counterparty scores; `observe.ts#Observation.contractor` (1503–1513) does not | source-verified | Observable | partial (CP-09) |
| Score cannot be caller-forged | No `score`/`reputation` argument read in `hire_contractor`; `contractorContext` derives from state only | source-verified | Reachable | pass |
| Score changes after an expired booking | `coop-system.ts#settleDueContractorBookings` (429–446) emits expiry notice without `adjustReputation` | source-verified | Settled | **fail (CP-05)** |

## Full trace

- **Public tool/action + exact schema.** `get_contractor_market` publishes `contractorScore` and `cancellationPct`; `get_competitors` publishes reputation-derived capacity context; `get_machinery_status` consumes score in `remainingCapacityPct`/`quotedRateCents` but does not echo the score.
- **Registration / availability predicate.** `machinery.ts#machineryToolEntries` (180); `registry.ts#availableToolsForState` (498–517).
- **Handler.** `machinery.ts#hire_contractor.invoke` immediate honour (1392–1406), booked honour (returns at 1160–1190 with no reputation call), cancel (1477–1492).
- **Engine mutation.** `reputation.ts#adjustReputation` writes `{score, defaults, violations, lastUpdateYearIndex, lastUpdateDay, lastReason}`; `getCounterpartyReputation` supplies the next booking's score; Night settlement has no reputation mutation (CP-04).
- **Scheduler / Night caller.** `labor-system.ts#runNightDomainPasses` (606–611) → `coop-system.ts#settleDueContractorBookings` (402–515); no `adjustReputation` import there (source-verified).
- **Persisted state + invariants.** `state.reputation.counterparties.contractor` persisted in canonical state; `reputation.ts#clampScore` (269–275) bounds 0..100; `state/invariants.ts` runs on ticks.
- **Observation / alert.** Honour reason `'contractor job honoured'` and cancel reason `'contractor booking cancelled'` stored in `lastReason` but not emitted as notices; no alert communicates a reputation delta to the agent.
- **Ledger / NAV settlement.** Reputation is explicitly not valued into NAV (`reputation.ts` 1–8); it only changes capacity (and therefore quoted rate).
- **Exact source symbols.** `reputation.ts#adjustReputation`, `#getCounterpartyReputation`, `#DEFAULT_REPUTATION_SCORE`, `#clampScore`; `contractor-capacity.ts#reputationAdjustedContractorCapacityPct`, `#contractorAdjustedRemainingPct`; `machinery.ts#contractorContext`, `#hire_contractor`, `#cancel_contractor_booking`, `#get_contractor_market`.

## Findings

CP-04, CP-05, CP-09. Runtime not re-probed.

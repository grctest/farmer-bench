# Stage 4: Standing effects — harvest-logistics-farmer

## Stage verdict

Partially functional (reputation wired on hire_contractor only — source-verified)

## Scope

`get_reputation`/`get_community` versus `hire_contractor`/`cancel_contractor_booking`; contractor reputation into price, terms and future capacity; `manage_harvest crew` comparison.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_reputation` and `get_community` are provider-visible reads (`communityToolEntries`, observe group); `hire_contractor`/`cancel_contractor_booking` in `machinery` | source-verified |
| Provider schema / fallback / aliases | Reads are `*`; mutation tools are M/A/E and `hire_contractor` is additionally filtered by `externalLaborAllowed(state)` | source-verified |
| Dispatcher validation | Dispatcher checks prerequisite/domain availability and phase before handler; reputation reads need no prerequisites | source-verified |
| Handler | `cancel_contractor_booking` calls `adjustReputation(state, COUNTERPARTY.contractor, -3, 'contractor booking cancelled')` | source-verified |
| Engine mutation | `reputationAdjustedContractorCapacityPct` scales remaining capacity by contractor score; `reputationPriceMultiplier`/`reputationTermsMultiplier` price standing on sale paths | source-verified |
| Scheduler / Night caller | No Night caller re-scores contractor booking standing; standing updates are synchronous on cancellation | source-verified |
| Persisted state / invariants | `programsState.applications`/community standing seam bounded by community and reputation invariants | source-verified |
| Observation / alert | `get_reputation` and `get_community` publish scores/bands; bids quote `remainingCapacityPct` and cancellation terms | source-verified |
| Ledger / NAV / scoring | Reputation changes no direct ledger entry; it changes future quoted rate/capacity and therefore later cash postings | source-verified |

## Positive path

A canceled booking drops contractor reputation by 3, `get_reputation` shows the new score/band, and a subsequent `hire_contractor` quote reflects reduced `remainingCapacityPct` via `contractorContext`.

## Negative / guard path

A clean `manage_harvest action=crew` booking posts cost but leaves contractor reputation unchanged; cancelling an unknown booking returns `UNKNOWN_BOOKING` with no standing hit.

## Exact source citations

- src/farmbench/tools/registry/machinery.ts#cancel_contractor_booking
- src/farmbench/engine/reputation.ts#adjustReputation
- src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct
- src/farmbench/tools/registry/machinery.ts#contractorContext
- src/farmbench/tools/registry/community.ts#communityToolEntries

## Evidence labels

**source-verified** for all registry, handler, mutation, Night, observation and scoring rows; **historical** for any prior `agent-readiness*/` lead; **committed-artifact** for the published reference baseline. No row is **runtime-probed**: no dispatcher run, test, script, provider or seed probe was executed.

## Stage-specific findings


- **M-33-5 (Medium)** — Advertised standing feedback exists only on the hire_contractor/cancel path, not on `manage_harvest crew`.

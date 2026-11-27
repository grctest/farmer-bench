# Stage 10 — Standing and reputation consequences

**Stage verdict: Partially functional.** The −3 cancellation delta, persisted score, 0.8/1.0/1.2 capacity mapping and reputation read from state are present. The `+2` honouring delta is unreachable for spraying, so the service can damage standing but never improve it.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `+2` honouring and `−3` cancellation exist in source | `machinery.ts:1392-1406` (+2), `:1477-1492` (−3) | source-verified |
| `+2` reachable for spraying | **No**: spraying immediate path returns before the +2 call (`machinery.ts:974-993,1392-1406`); Night settlement has no reputation call (`coop-system.ts:402-514`) | source-verified |
| Score persisted | `reputation.ts:119-151` `adjustReputation` writes `state.reputation.counterparties[contractor]` | source-verified |
| Next booking reads updated score | `machinery.ts:120-130` `contractorContext`; `contractor-capacity.ts:327-340` applies it | source-verified |
| 0/50/100 → 0.8/1.0/1.2 | `contractor-capacity.ts:385-400` `0.8 + score/250`, clamped | source-verified |
| Score surfaced in observation/status | `get_contractor_market` returns `contractorScore` (`machinery.ts:877-878`); observation reputation view `observe-views.ts:2360-2369` | source-verified |
| Bounds 0–100 | `reputation.ts:35-40`, `:133` `clampScore` | source-verified |

## Full trace

**Public tool/action + exact schema.** No reputation argument is accepted by `hire_contractor`, `cancel_contractor_booking`, or `spray_field`; score is state-derived. `get_contractor_market` exposes it read-only.

**Registration/availability predicate.** Reputation has no tool registration; it is an engine seam consumed by booking availability (`contractor-capacity.ts:336-339`).

**Handler.** `adjustReputation` calls at `machinery.ts:1403-1405` (+2, immediate honoured jobs) and `:1489-1491` (−3, cancellation). No call in `coop-system.ts`.

**Engine mutation.** Reputation record fields `score`, `defaults`, `violations`, `lastUpdateYearIndex`, `lastUpdateDay`, `lastReason` (`reputation.ts:134-141`). `violations` increments on any negative delta.

**Scheduler/Night caller.** Night settlement does not adjust reputation; this is the missing writer for +2 (CS-04).

**Persisted state + invariants.** Reputation is part of hashed state; `assertStateInvariants` validates community/reputation state via `invariants-community.ts` (per `invariants.md`). Score is bounded.

**Observation/alert.** Score appears in `get_contractor_market` output and observation reputation view; no alert for a damaged contractor relationship.

**Ledger/NAV settlement.** Reputation has no direct ledger posting; it changes future capacity (and therefore future price), which is source-visible but not economically probed.

**Findings:** CS-04 (High), CS-05 (High, wrong quote view for standing-driven capacity).

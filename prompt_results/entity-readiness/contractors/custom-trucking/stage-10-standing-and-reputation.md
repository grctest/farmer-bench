# Stage 10 — Standing and reputation consequences

**Claim scope.** Verify +2 honouring / −3 cancellation, that `reputationAdjustedContractorCapacityPct` reads the updated score on the next booking, that 0/50/100 → 0.8/1.0/1.2, and that the score is persisted and surfaced for planning. All **source-verified**; runtime not re-probed.

## Evidence matrix

| Claim | Source symbols (file:line) | Evidence class | Result |
|---|---|---|---|
| +2 on immediate honour, −3 on cancellation | `machinery.ts:1391–1406`, `:1476–1492`; `reputation.ts#adjustReputation:119–151` (`clampScore` at `:133`) | source-verified | pass for immediate/cancel; **fail for booked-window honour (CT-04)** |
| Score read from persisted state on each booking | `machinery.ts#contractorContext:121–130` → `getCounterpartyReputation(state,'contractor').score` (`:128`); `reputation.ts#getCounterpartyReputation:84–92` | source-verified | pass |
| 0/50/100 → 0.8/1.0/1.2 capacity factor | `contractor-capacity.ts#reputationAdjustedContractorCapacityPct:385–400` (`0.8 + score/250` at `:395`, clamped `:396–399`) | source-verified | pass |
| Reputation affects capacity only, not price or cash | Factor applied in `contractorAdjustedRemainingPct` (`:327–340`); quoted rate derives from remaining pct (`contractorQuotedRateCents:153–158`) so score indirectly changes the rate through scarcity — but no direct cash mint exists | source-verified | pass with caveat |
| Score persisted across tick/year and validated | `reputation.ts:142–150`; `invariants-community.ts#assertCounterpartyReputation:59–89` (score 0..100 bounded) | source-verified | pass |
| Score surfaced to the agent | `get_contractor_market` publishes `contractorScore` (`machinery.ts:877`); observation publishes counterparty reputation bands (`observe-views.ts:2360–2369`) | source-verified | pass |

## Full trace

- **Public tool/action + exact schema.** `hire_contractor` (immediate and future variants), `cancel_contractor_booking`, `get_contractor_market` (read score), `get_observation` (read reputation view).
- **Registration/availability predicate.** Standard hire/cancel gating; reputation tools are not separate registrations.
- **Handler.** Reputation mutations occur inside the hire handler (`:1391–1406`, `:1476–1492`) and nowhere in the future-booking settlement path (`coop-system.ts:402–515` — CT-04). `contractorContext` reads the score at booking time (`:128`) and passes it into `bookContractor` via `contractorScore` (`:1098`, `:1199`).
- **Engine mutation.** `reputation.counterparties['contractor']` record `{score, defaults, violations, lastUpdateYearIndex, lastUpdateDay, lastReason}` (`reputation.ts:134–149`). A negative delta increments `violations` (`:137`).
- **Scheduler/Night caller.** No Night reputation pass touches the contractor score; settlement leaves it unchanged (CT-04). `assertStateInvariants` validates the seam on every tick (`tick.ts:102–104`).
- **Persisted state + invariants.** Score is a bounded integer (`reputation.ts:38–40`, `invariants-community.ts:59–89`); `adjustReputation` clamps both endpoints (`:133`).
- **Observation/alert.** `get_contractor_market` response `contractorScore` (`machinery.ts:877`); observation reputation band view (`observe-views.ts:2360–2369`); `get_observation` includes `reputation` (`observe.ts:1710`). No alert warns of a damaged contractor relationship specifically (CT-06).
- **Ledger/NAV settlement.** Reputation is deliberately not valued into NAV (`reputation.ts:6–7`); the score changes access/capacity only. No cash is posted by a reputation delta.
- **Evidence class:** source-verified; runtime not re-probed.

## Gates

- **Exposed:** pass.
- **Reachable:** pass — score is read by the same handler that books.
- **Executed:** partial — immediate and cancel deltas execute; honouring a scheduled booking does not (CT-04).
- **Effective:** pass for the 0.8–1.2 capacity factor; pass for state-derived reads.
- **Observable+recoverable:** pass for score readback; no contractor-specific damage alert (CT-06).
- **Settled+durable:** pass — reputation persists and is validated.
- **Repeatable+economical:** not verifiable without a fixed-seed run.

Findings: CT-04, CT-06.

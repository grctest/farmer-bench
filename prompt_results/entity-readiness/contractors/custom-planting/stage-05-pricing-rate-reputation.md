# Stage 5 — Pricing, rate curves and reputation (§3.5)

**Stage verdict: Partially functional. The 3200×(1+1.5·bookedShare²) curve, 8000¢ ceiling, quote floor and reputation factor are source-verified; a hard-coded ceiling, caller-controlled rate with no upper bound and reputation-sensitive `nextAvailableWeek` remain. Evidence class: source-verified; runtime not re-probed.**

## Evidence matrix

| Claim | Exact source symbol | Class | Gate | Result |
|---|---|---|---|---|
| `contractorRate = base × (1 + 1.5·booked²)` capped at `2.5×base` | `src/farmbench/engine/commercial-helpers.ts#contractorRate` (8–18, line 16–17) | source-verified | Effective | pass |
| `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5` (→ 8000¢ for plant) | `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE` (68); `#BASE_RATE_CENTS.plant = 3200` (34) | source-verified | Effective | pass (arithmetic) |
| Ceiling constant is not actually consumed by the rate function | `commercial-helpers.ts#contractorRate` literal `2.5` at line 17; no import of the constant | source-verified | Effective | drift (CP-10) |
| Quote is `ceil(rateCents/10)` per acre | `machinery.ts#hire_contractor` (1111, 1212) | source-verified | Effective | pass |
| Offered rate ≥ quote | `machinery.ts` (1112–1129): rejects `ratePerAcre < quotedRatePerAcre`; immediate path uses engine rate directly (1212–1213) | source-verified | Effective | pass |
| Reputation factor `0.8 + score/250` applied to capacity only | `contractor-capacity.ts#reputationAdjustedContractorCapacityPct` (385–400, line 395); 0→0.8, 50→1.0, 100→1.2 | source-verified | Effective | pass |
| Score read from persisted state | `machinery.ts#contractorContext` (121–130) → `src/farmbench/engine/reputation.ts#getCounterpartyReputation` (84–92) | source-verified | Effective | pass |
| Price cannot buy capacity or mint cash | `contractor-capacity.ts#bookContractor` (265–318) ignores `offeredRateCents`; posting debits expense and credits cash (`machinery.ts` 1317–1329, `coop-system.ts` 480–492) | source-verified | Effective / Settled | pass |
| Caller can set an unbounded offered rate in the booked path | `machinery.ts` (1112–1114, 1130) uses caller `ratePerAcre` with only a lower bound; `lockedCostCents` becomes caller-controlled | source-verified | Settled | **fail (CP-03/CP-11)** — cash burn, no mint |
| `ContractorBooking.cancellationPenaltyCents` uses crewDays, tool uses locked cost ×25% | `contractor-capacity.ts#cancellationPenaltyCents` (343–354) and `#cancellationPenaltyFromCostCents` (359–363); `machinery.ts` (1187–1188, 1451) | source-verified | Settled | drift (CP-10) |

## Full trace

- **Public tool/action + exact schema.** `get_machinery_status` publishes `quotedRateCents` and `baseRateCents` (206–233); `get_contractor_market` publishes `cancellationPct` and score (871–880); `hire_contractor` admits `rateCentsPerAcre`/`rate` via generated closed schema.
- **Registration / availability predicate.** As stage 1/4; rate fields are part of the single registry entry (no duplicate registration; `registry.ts#TOOL_BY_NAME` 432–441).
- **Handler.** `machinery.ts#hire_contractor.invoke`: booked quote (1093–1099, 1111), quote-floor validation (1112–1129), locked cost (1130), immediate rate (1194–1213), ledger post (1317–1329). Cancellation penalty (`machinery.ts` 1451).
- **Engine mutation.** Cost derived from engine rate on immediate path; from caller rate (floored by quote) on booked path. Reputation read via `contractorContext`, written only on immediate honour (`machinery.ts` 1392–1406) and cancel (`1477–1492`).
- **Scheduler / Night caller.** Night charge uses persisted `amountCents` (`coop-system.ts` 419, 480–492), not a recomputed rate; no reputation update there (CP-04).
- **Persisted state + invariants.** `amountCents` on the scheduled booking; `rate` is echoed in the tool result but not persisted (`machinery.ts` 1165–1189). Ledger `assertLedgerBalanced` (`ledger.ts` 214–...) enforces double-entry balance, not rate correctness.
- **Observation / alert.** `get_machinery_status` and `get_contractor_market` publish quotes; `observe.ts#Observation.contractor` does not publish rate (1503–1513); `reputation` array is published in `observe-views.ts` 2360–2369.
- **Ledger / NAV settlement.** Immediate: debit `contractor_expense` / credit `cash` (`machinery.ts` 1317–1329). Booked: same at Night (`coop-system.ts` 480–492). Cancel: 25% of locked cost (`machinery.ts` 1451–1475).
- **Exact source symbols.** `commercial-helpers.ts#contractorRate`; `contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE`, `#contractorQuotedRateCents`, `#reputationAdjustedContractorCapacityPct`, `#cancellationPenaltyFromCostCents`; `machinery.ts#contractorContext`, `#hire_contractor`; `reputation.ts#getCounterpartyReputation`, `#adjustReputation`.

## Findings

CP-03, CP-04, CP-10, CP-11. Runtime not re-probed; quote arithmetic is source-derived, not a run result.

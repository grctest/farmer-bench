# Stage 5 — Pricing, rate curves and reputation

Stage 5 asks whether `contractorRate` and `contractorQuotedRateCents` implement 3500 × (1 + 1.5 × bookedShare²) capped at 8750¢/acre, whether quoted per-acre is `ceil(rateCents/10)` with the offered rate at or above it, and whether reputation applies 0.8 + standing/250 to capacity (not price) from persisted state. Verdict: **partially functional** — the curve and ceiling are exactly as documented and price cannot mint crews, but the handler's charge is 10× below the published base and the reputation factor can inflate physical capacity above the seeded pool (CCH-03, CCH-06). No runtime probe was run.

## Gate assessment

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | `get_contractor_rate` (advisory), `get_contractor_market`, `get_machinery_status` publish rate/capacity |
| Reachable | Pass | Quote and reputation reads from state |
| Executed | Pass | `contractorRate` called by quote and booking paths |
| Effective | Fail for economics | Charge = `ceil(rateCents/10)` × acres, not published cents/acre |
| Observable + recoverable | Partial | Advisory rate tool disagrees with charged rate |
| Settled + durable | Partial | Ledger posts the reduced charge |
| Repeatable + economical | Partial | Curve deterministic; 10× mis-scaling distorts any profitability analysis |

## Evidence matrix

| # | Material claim | Exact source symbol / line | Evidence class | Result |
|---|---|---|---|---|
| E1 | `contractorRate = base × (1 + 1.5·booked²)` capped at `base × 2.5` | `commercial-helpers.ts#contractorRate:8-18`; `contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE:68` | source-verified | pass |
| E2 | 3500 base → 8750 ceiling | `contractor-capacity.ts#BASE_RATE_CENTS:27` (3500) × ceiling 2.5 | source-verified (arithmetic) | pass |
| E3 | `contractorQuotedRateCents` delegates to `contractorRate` | `contractor-capacity.ts#contractorQuotedRateCents:153-158` | source-verified | pass |
| E4 | Quoted per-acre = `ceil(rateCents/10)` | `machinery.ts:1111`, `1212` | source-verified | pass (matches prompt literal) |
| E5 | Offered rate must be ≥ quote | `machinery.ts:1115-1129` | source-verified | pass |
| E6 | Charge equals the published cents/acre curve | `machinery.ts:1130`, `1213` vs `commercial-helpers.ts:16-17` | source-verified | fail (CCH-03) |
| E7 | Reputation factor = 0.8 + score/250, clamped 0..100 | `contractor-capacity.ts#reputationAdjustedContractorCapacityPct:385-400` | source-verified | pass |
| E8 | Score resolved from persisted `state.reputation`, not caller labels | `machinery.ts#contractorContext:121-130`; `reputation.ts#getCounterpartyReputation:84-92` | source-verified | pass |
| E9 | Reputation applied to capacity, not price | `contractor-capacity.ts#contractorAdjustedRemainingPct:327-340` (only pct), `bookContractor:279-287` | source-verified | pass |
| E10 | Reputation cannot exceed physical pool | factor 1.2 × remaining pct at score 100 | source-verified | fail (CCH-06) |
| E11 | Advisory `get_contractor_rate` echoes full rate | `markets.ts:198-214` (`rateCents: rate`) | source-verified | confirms E6 mismatch |
| E12 | Economic inputs caller-controlled | `machinery.ts:1113-1114` caller `rateCentsPerAcre` accepted above floor; `:1002-1009` caller acres | source-verified | fail (CCH-05) |

## Full trace

- **Public tool/action + exact schema.** `get_contractor_rate` (`markets.ts:198-202`, phase `*`, generated schema) accepts `baseCents`/`remainingCapacityPct`; `get_contractor_market` returns `quotes[].weeks[].quotedRateCents` plus `contractorScore` and `cancellationPct` (`machinery.ts:870-881`); `get_machinery_status` returns reputation-adjusted `quotedRateCents` (`machinery.ts:221-233`); `hire_contractor` accepts `rate`/`rateCentsPerAcre`.
- **Registration / availability predicate.** All three are single registered entries (`markets.ts:198`, `machinery.ts:845`, `machinery.ts:888`); `registry.ts#TOOL_BY_NAME:432-441` throws on duplicates.
- **Handler.** `get_contractor_rate` calls `contractorRate` inside try/catch mapping `RangeError` to `CONTRACTOR_UNAVAILABLE` (`markets.ts:204-215`); `hire_contractor` computes `quotedRatePerAcre = ceil(rateCents/10)` and `costCents = ratePerAcre × acres`.
- **Engine mutation.** No rate state stored on the quote; the booking stores `amountCents` and `quantity: crewDays`, not the rate itself (`machinery.ts:1149-1159`). Reputation is mutated only at honour/cancel (`machinery.ts:1392-1406`, `:1476-1493`).
- **Scheduler / Night caller.** Night settlement charges the already-locked `amountCents` (`coop-system.ts:419`, `:488`) and never recomputes the rate.
- **Persisted state + invariants.** `contractorScore` read from `state.reputation`; score bounded 0..100 by `reputation.ts#clampScore:270-275`, validated by `assertReputation` (`invariants.ts:131`).
- **Observation / alert.** Under-quote rejection returns `{quotedRatePerAcre}` (`machinery.ts:1120-1128`) — the reduced figure, not the published 3500¢ base.
- **Ledger / NAV settlement.** `contractor_expense` debit and cash credit at `ratePerAcre × acres` (`machinery.ts:1317-1328`; `coop-system.ts:480-492`); NAV reads cash via `scoring.ts#computeNav:635-640`.
- **Exact source symbols.** `commercial-helpers.ts#contractorRate`; `contractor-capacity.ts#contractorQuotedRateCents#CONTRACTOR_RATE_CEILING_MULTIPLE#reputationAdjustedContractorCapacityPct#contractorAdjustedRemainingPct#bookContractor`; `tools/registry/machinery.ts#hire_contractor#contractorContext`; `tools/registry/markets.ts#get_contractor_rate`; `engine/reputation.ts#getCounterpartyReputation#adjustReputation`.
- **Evidence class.** All source-verified, including the arithmetic that 3500 × (1+1.5·0²) = 3500 but the handler charges ceil(3500/10) = 350. Committed-artifact intent: `lat.md/engine-support.md:43-47`, `lat.md/community-welfare.md:19-23`. Runtime behavior **not re-probed**.

## Findings

CCH-03 (High), CCH-06 (Medium). Fixes and regression scenarios are in `findings-and-fixes.md`.

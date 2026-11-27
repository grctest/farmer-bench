# Stage 5 — Pricing, rate curves, and reputation

Verdict: **Partially functional** (curve, ceiling, quote floor, and reputation factor are correct; two published surfaces disagree and the advertised per-acre unit is 10× the charged quote). Evidence class: **source-verified**.

## Evidence matrix

| Claim | Source symbol / file:line | Evidence class | Result |
|---|---|---|---|
| `contractorRate = base*(1+1.5*booked²)` capped at 2.5× base | `commercial-helpers.ts#contractorRate` 8–18 (`16`, `17`); `contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE` 68 (2.5) | source-verified | pass (30000¢ ceiling for tiling) |
| `booked = 1 - remaining/100` | `commercial-helpers.ts:15` | source-verified | pass |
| Quote `ceil(rateCents/10)` per acre, offered rate ≥ quote | `machinery.ts:1111, 1112–1129` (future), `1212` (immediate quote) | source-verified | pass |
| Caller cannot underpay the quote | `machinery.ts:1115–1129` rejects non-integer or `< quotedRatePerAcre` | source-verified | pass |
| Reputation factor `0.8 + score/250` (0→0.8, 50→1.0, 100→1.2), clamped | `contractor-capacity.ts#reputationAdjustedContractorCapacityPct` 385–400 (`395`) | source-verified | pass |
| Reputation applies to capacity, read from persisted state | `machinery.ts#contractorContext` 121–130 (`getCounterpartyReputation(state,'contractor').score`); applied in `contractorAdjustedRemainingPct` 327–340 | source-verified | pass |
| Price cannot buy crew-days | `bookContractor` 278–283 ignores `offeredRateCents` | source-verified | pass |
| Market readouts agree on capacity/rate | `get_machinery_status` 206–233 uses adjusted pct; `get_contractor_market` 856–869 uses raw `contractorWeekQuote` | source-verified | **fail (`TDI-M1`)** |
| Advertised base/cap equals charged per-acre cost | `contractor-capacity.ts:30` (12000¢), `:68` (2.5×=30000¢) vs quote `ceil(rateCents/10)` = 1200–3000¢/acre (`machinery.ts:1111,1212`) | source-verified | **fail (`TDI-M4`)** unit mismatch |

## Full trace

- **Public tool/action + exact schema:** `get_machinery_status`, `get_contractor_market`, `get_competitors` read quotes; `hire_contractor` accepts `rateCentsPerAcre`/`rate`; `get_contractor_market` publishes `contractorScore` and `cancellationPct` (`machinery.ts:877–879`).
- **Registration / availability predicate:** stages 1/4.
- **Handler:** `machinery.ts:206–233`, `851–882`, `1111–1130`, `1212–1213`; engine helpers `contractorWeekQuote` 229–256, `contractorQuotedRateCents` 153–158, `contractorRate` 8–18.
- **Engine mutation:** none in quote tools; booking stores `lockedCostCents = ratePerAcre*acres` (`machinery.ts:1130`) and `cancellationPenaltyCents` from cost (`1187–1188`).
- **Scheduler/Night caller:** rate is recomputed at each quote; `coop-system.ts:479` settles the stored `amountCents` without repricing — so a rate quoted at booking time is honored later.
- **Persisted state + invariants:** `scheduled[].amountCents` is the locked cost; `assertSafeInteger` in ledger posting (`ledger.ts:176`) requires integer cost → `TDI-H1` intersection.
- **Observation / alert:** `get_machinery_status` exposes `quotedRateCents`, `index`, `remainingCapacityPct`, `nextAvailableWeek`; `get_contractor_market` exposes raw weeks. `regionalContractorIndex` (`contractor-capacity.ts:167–174`) gives a rising crunch index.
- **Ledger / NAV settlement:** `contractor_expense` debit reduces cash/NAV; no asset side (`TDI-H3`).
- **Exact source symbols:** `commercial-helpers.ts:8–18`; `contractor-capacity.ts:68, 153–158, 167–174, 229–256, 327–340, 385–400`; `machinery.ts:206–233, 851–882, 1111–1130, 1212–1213`; `advanced-systems.ts:1805–1811`.
- **Evidence class:** source-verified; runtime not re-probed.

## Gates

Exposed **pass** · Reachable **pass** · Executed **pass** · Effective **partial** (`TDI-M1`, `TDI-M4`) · Observable+recoverable **partial** · Settled+durable **pass** · Repeatable+economical **partial** (`TDI-H3`).

Findings: `TDI-M1`, `TDI-M4`, `TDI-H3`.

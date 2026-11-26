# Stage 5 — Pricing, rate curves and reputation

Persona: seed `farmbench-audit-baling-2026`, `standard`, default opening, 365-day horizon. **Source-verified**; no runtime probe.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | quoted rate in `get_machinery_status` / `get_contractor_market` |
| Reachable | Pass | rate floor enforced in future-booking path |
| Executed | Pass (source) | `contractorQuotedRateCents` → `contractorRate` on every quote |
| Effective | Pass | 1400×(1+1.5·booked²), capped at 3500; reputation 0.8–1.2 on capacity only |
| Observable + recoverable | Pass | quote, quotedRatePerAcre, contractorScore published |
| Settled + durable | Pass (source) | locked cost = integer rate × acres; reputation persisted |
| Repeatable + economical | Pass (source) | overpay cannot mint cash or capacity |

## Evidence matrix

| Claim | Exact source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| `contractorRate = base*(1+1.5·booked²)`, cap `base*2.5` | `commercial-helpers.ts:8-18` (line 16 = curve, line 17 = cap) | source-verified | Pass |
| `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5` → 3500¢/acre for baling | `contractor-capacity.ts:68`; `BASE_RATE_CENTS.baling=1400` at 31 | source-verified | Pass |
| `contractorQuotedRateCents` drives quote | `contractor-capacity.ts:153-158`; called at `250-253` and `machinery.ts:224-227` | source-verified | Pass |
| `contractorRate` throws `CONTRACTOR_UNAVAILABLE` at ≤0 remaining | `commercial-helpers.ts:12-14`; guarded by `remaining > 0` at `contractor-capacity.ts:251` | source-verified | Pass |
| Quote floor `ceil(rateCents/10)` per acre | `machinery.ts:1111` (future), `1212` (immediate) | source-verified | Pass |
| Offered rate ≥ quote enforced | `machinery.ts:1112-1129` (`VALIDATION_ERROR` if `< quotedRatePerAcre`) | source-verified | Pass (future path only; immediate path has no caller rate) |
| Higher offer creates no crew-days/cash | `contractor-capacity.ts:270,274-287`; `machinery.ts:1130` (`lockedCostCents = ratePerAcre*acres`, caller pays self) | source-verified | Pass |
| `reputationAdjustedContractorCapacityPct = 0.8 + score/250` | `contractor-capacity.ts:385-400` (factor at 395) | source-verified | Pass (0→0.8, 50→1.0, 100→1.2; clamped 0..100) |
| Standing read from persisted state | `machinery.ts:120-130` (`getCounterpartyReputation(state,'contractor').score`); `reputation.ts:119-151` | source-verified | Pass |
| Reputation applied to capacity only, not price/mint | `contractor-capacity.ts:327-340`; `contractorRate` takes only remaining pct (`commercial-helpers.ts:8-18`) | source-verified | Pass |

## Full trace

- **Public tool/action + schema:** `get_machinery_status` quote rows, `get_contractor_market` weeks, `hire_contractor` with `rateCentsPerAcre`/`rate`.
- **Registration/availability predicate:** as stages 1–4; reads phase `*`, hire phase `M/A/E` + external labour.
- **Handler:** `machinery.ts:206-233` (status quotes), `851-882` (market), `1093-1110` (booking), `1111-1129` (rate floor), `1212-1213` (immediate rate/cost).
- **Engine mutation:** `contractorWeekQuote` (`contractor-capacity.ts:229-256`) → `contractorQuotedRateCents` → `contractorRate`; `reputationAdjustedContractorCapacityPct` (`385-400`) reduces capacity for poor standing; no rate change from reputation.
- **Scheduler/Night caller:** `settleDueContractorBookings` charges the locked cost (`coop-system.ts:480-492`); it does not re-price at settlement.
- **Persisted state + invariants:** locked cost in `scheduled[].amountCents` (`machinery.ts:1154`); reputation in `state.reputation` (`reputation.ts:142-150`); scored in `scoring.ts:813-853`.
- **Observation/alert:** `contractorScore` in `get_contractor_market` data (`machinery.ts:877-878`); reputation bands in `observe-views.ts:2365-2369`.
- **Ledger/NAV settlement:** `contractor_expense`/`cash` posting at the locked cost; overpayment simply lowers NAV — no cash mint.
- **Exact source symbols:** as in the matrix. Evidence class **source-verified**.

## Stage verdict

Pricing/reputation curve is **source-verified fully functional**. The only related defect is the caller-controlled *cost* from fractional acres (CB-01) and the missing honouring +2 (CB-02, stage 10).

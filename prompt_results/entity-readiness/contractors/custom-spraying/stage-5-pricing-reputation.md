# Stage 5 — Pricing, rate curves, and reputation

**Stage verdict: Partially functional.** The 900 × (1 + 1.5 × bookedShare²) curve, 2.5× ceiling, `ceil(rateCents/10)` quote floor, and 0.8–1.2 reputation factor are implemented and source-derived. The public market read ignores reputation, and the ceiling constant is bypassed by a hardcoded literal.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `rate = base*(1+1.5*booked²)`, capped at 2.5× | `commercial-helpers.ts:8-18` (`booked = 1-remaining/100`, `:16` formula, `:17` cap) | source-verified |
| Ceiling uses `CONTRACTOR_RATE_CEILING_MULTIPLE` | **No**: constant declared `contractor-capacity.ts:68` but `commercial-helpers.ts:17` hardcodes `baseCents*2.5` | source-verified |
| Per-acre quote `ceil(rateCents/10)`; offered rate ≥ quote | `machinery.ts:1111` quote, `:1112-1129` floor check (booking); `:1212` engine-derived rate (immediate) | source-verified |
| Standing read from persisted state | `machinery.ts:120-130` `contractorContext` → `getCounterpartyReputation(state,'contractor').score` (`reputation.ts:84`) | source-verified |
| 0/50/100 → 0.8/1.0/1.2 capacity only | `contractor-capacity.ts:385-400` `factor = 0.8 + score/250`, clamped `[0,100]`; applied in `:327-340` before rate is computed (`:284-287`) | source-verified |
| Trusted farm gains access but cannot alter rate or buy capacity | `contractor-capacity.ts:279-287` rate uses adjusted remaining, not the offered rate; `offeredRateCents` never used (`:265-273`) | source-verified |
| Quotes published before commitment | `machinery.ts:206-233,856-868`; `contractor-capacity.ts:229-256` | source-verified |
| Market read reflects this farm's reputation | `get_contractor_market` uses raw `contractorWeekQuote` (`machinery.ts:857-863`); `get_machinery_status` uses adjusted (`machinery.ts:214-217`) | source-verified |

## Full trace

**Public tool/action + exact schema.** `get_machinery_status` / `get_contractor_market` publish `baseRateCents`, `quotedRateCents`, `remainingCapacityPct`, `index`, `nextAvailableWeek`; `hire_contractor` accepts `rateCentsPerAcre|rate` but exported schema omits it (CS-03). `reputation` is not an agent-supplied argument anywhere.

**Registration/availability predicate.** Read tools phase `*`; `hire_contractor` phase M/A/E + external-labour gate (stage 1). No duplicate registration (`registry.ts:431-439`).

**Handler.** `machinery.ts:206-233` (status), `:856-868` (market), `:1093-1129` (booking quote + floor), `:1194-1213` (immediate quote, engine-derived).

**Engine mutation.** `contractorRate` called via `contractorQuotedRateCents` (`contractor-capacity.ts:153-158`); rate is embedded in the `contractor_booking.amountCents` (`machinery.ts:1130`) and in `ContractorBooking.rateCents` (`:288-298`). No cash moves until Night (stage 9).

**Scheduler/Night caller.** Night settlement reads persisted `amountCents`, not a recomputed rate (`coop-system.ts:419,480-492`), so the locked quote is honoured.

**Persisted state + invariants.** `amountCents` integer invariant gap CS-02. Reputation score persists in `state.reputation.counterparties.contractor` (`reputation.ts:142-150`); scoring reads cash and NAV (`scoring.ts:635,813`).

**Observation/alert.** `contractorScore` is returned by `get_contractor_market` (`machinery.ts:877-878`) and indirectly through the observation reputation view (`observe-views.ts:2360-2369`); `buildObservation` exposes no contractor rate curve directly (stage 11).

**Ledger/NAV settlement.** One posting of `ratePerAcre*acres` at Night (`coop-system.ts:480-492`); the offered rate above quote is accepted but never charged extra (no mint beyond the quote floor is prevented because the agent may voluntarily overpay — source-verified, not economically probed).

**Findings:** CS-05 (High), CS-10 (Low), CS-02 (Critical, shared).

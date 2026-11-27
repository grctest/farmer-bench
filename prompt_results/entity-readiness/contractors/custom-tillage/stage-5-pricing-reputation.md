# Stage 5 — Pricing, rate curve and reputation

Stage verdict: **Partially functional**. The 2500 × (1 + 1.5 × bookedShare²) curve, 6250¢ ceiling, `ceil(rateCents/10)` quote floor and 0.8–1.2 standing factor are all live; the exported ceiling constant is however unused, and the standing factor can inflate bookable crew-days above the physical pool.

Persona: fixed seed `farmbench`, `standard`, conventional field, week 5, 365-day horizon. Dispatcher probes **not authorized**; runtime **not re-probed**.

## Evidence matrix

| Material claim | Exact source symbol (file:line) | Evidence class |
|---|---|---|
| Rate formula `base × (1 + 1.5 × booked²)`, cap `base × 2.5` | `src/farmbench/engine/commercial-helpers.ts#contractorRate` :8-18 (`booked` :15, formula :16, cap :17) | source-verified |
| Exported ceiling multiple is 2.5 but never imported by the rate helper | `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE` :68; `commercial-helpers.ts` :17 hardcodes `2.5`; repo-wide search shows no other use | source-verified |
| Base rate 2500 for `till` | `contractor-capacity.ts#BASE_RATE_CENTS` :26-36 (`till: 2500` :33), read via `#contractorBaseRateCents` :75-81 | source-verified |
| Quote = `ceil(rateCents/10)` per acre | `src/farmbench/tools/registry/machinery.ts` :1111 (bookOnly), :1212 (immediate) | source-verified |
| Caller rate accepted only when integer and ≥ quote | `machinery.ts` :1112-1129; immediate path ignores caller rate and uses the quote :1212-1213 | source-verified |
| Reputation factor `0.8 + score/250`, clamped 0..100 | `contractor-capacity.ts#reputationAdjustedContractorCapacityPct` :385-400 (factor :395) | source-verified |
| Standing read from persisted state | `machinery.ts#contractorContext` :120-130 (`getCounterpartyReputation(state,'contractor').score`) | source-verified |
| Adjustment applies to capacity only; `offeredRateCents` never read | `contractor-capacity.ts#bookContractor` :265-318; `#contractorAdjustedRemainingPct` :327-340 | source-verified |
| Reputation can raise adjusted remaining pct above physical remaining (score 100 ⇒ ×1.2) | `contractor-capacity.ts#contractorAdjustedRemainingPct` :327-340; `#bookContractor` available-days conversion :280-283 | source-verified |
| `get_contractor_market` publishes raw (unadjusted) quote, so it can disagree with the charged rate | `machinery.ts#get_contractor_market` :857-861 vs `#get_machinery_status` :214-227 | source-verified |
| 0% → `RangeError` in the helper, guarded before call in tools | `commercial-helpers.ts#contractorRate` :12-14; `contractor-capacity.ts#contractorWeekQuote` :250-253 | source-verified |
| Design intent: rate curve, quote floor, reputation capacity, no cash mint | `lat.md/machinery-labor.md#Contractor capacity` :43-47; `lat.md/engine-support.md` :45-47 | committed-artifact |

## Full trace

- **Public tool/action + exact schema.** `get_machinery_status` (action `status`, phase `*`) publishes `quotedRateCents`, `baseRateCents`, `index`, `remainingCapacityPct`, `nextAvailableWeek` per 8 weeks (`machinery.ts` :221-233). `get_contractor_market` (action `get_contractor_market`, phase `*`) publishes raw `contractorWeekQuote` weeks + `contractorScore` + `cancellationPct` (:870-880). `hire_contractor` (action `hire_contractor`, phase `M/A/E`) admits `rate`/`rateCentsPerAcre` in its generated closed schema (`input-schema-fallbacks.json#tools.hire_contractor`). **Evidence: source-verified.**
- **Registration/availability predicate.** Single registrations at `machinery.ts#machineryToolEntries` orders 43, 71.9, 72; phase `*`/`M/A/E` and external-labour filters at `registry.ts#availableToolsForState` :498-517. **Evidence: source-verified.**
- **Handler.** `machinery.ts#get_machinery_status.invoke` :190-233, `#get_contractor_market.invoke` :851-882, `#hire_contractor.invoke` :894-1425 (quote floor :1111/:1212, rate gate :1112-1129, locked cost :1130/:1213). **Evidence: source-verified.**
- **Engine mutation.** Pricing itself is pure; the accepted rate multiplies acres into `lockedCostCents` (:1130, :1213), which becomes the Night booking `amountCents` (:1154) or the immediate `costCents` (:1213). No cash is minted by a higher offer: the bookOnly path holds no cash at booking time (:1012-1015), and the immediate path ignores caller rate entirely. **Evidence: source-verified.**
- **Scheduler/Night caller.** Night settlement charges `amountCents` exactly once (`coop-system.ts#settleDueContractorBookings` :419-492). **Evidence: source-verified.**
- **Persisted state + invariants.** Score persisted in `state.reputation.counterparties.contractor`; `adjustReputation` clamps score via `clampScore` (`src/farmbench/engine/reputation.ts#adjustReputation` :119-151). `assertStateInvariants` checks cash/ledger agreement (`invariants.ts` :699, :967-968). **Evidence: source-verified.**
- **Observation/alert.** `contractorScore` is published by `get_contractor_market` :877-878 and by `buildObservation`'s reputation array (`observe-views.ts` :2362-2369). **Evidence: source-verified.**
- **Ledger/NAV settlement.** `contractor_expense` debit + cash credit at the accepted rate × acres (`machinery.ts` :1317-1329; `coop-system.ts` :480-492). **Evidence: source-verified.**
- **Exact source symbols.** `commercial-helpers.ts#contractorRate`, `contractor-capacity.ts#BASE_RATE_CENTS#CONTRACTOR_RATE_CEILING_MULTIPLE#contractorQuotedRateCents#reputationAdjustedContractorCapacityPct#contractorAdjustedRemainingPct#bookContractor`, `machinery.ts#hire_contractor#get_machinery_status#get_contractor_market#contractorContext`, `reputation.ts#adjustReputation`. **Evidence: source-verified.**

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | Rate args present in provider schema; single registration. |
| Reachable | Pass | Quote floor and rate ≥ quote enforced; no caller-forged rate. |
| Executed | Pass | Curve and factor are live and used by both tool paths. |
| Effective | Partial | Curve effective; unused exported ceiling constant is drift (CT-08); standing inflates capacity (CT-09). |
| Observable/recoverable | Partial | Two market reads can publish different rates for the same week (CT-13). |
| Settled/durable | Pass | One charge at accepted rate; reputation persists. |
| Repeatable/economical | Not verifiable | No authorized fixed-seed season probe; one seed cannot establish entity profitability. |

Findings: CT-08, CT-09, CT-13 (see [findings-and-fixes.md](findings-and-fixes.md)).

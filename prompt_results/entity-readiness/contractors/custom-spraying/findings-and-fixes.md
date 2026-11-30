# Findings and fixes — `spraying` (Custom spray) (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Service exposed once, capacity-gated; booked sprays bound to a real gated `spray_field` order. Economic result: No profitability claim; the enabling-tool gate is now live on both immediate and booked paths.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`.

## Open findings

## SP-Q9 — Low: Published quote surface is nine weeks, not eight

**Where.** `machinery.ts:630,1899-1900` uses `weekCount = 9`; observation uses eight (`observe-views.ts:2996`); booking horizon is `currentWeek + 8` (`hire-contractor.ts:454`).

**Impact.** Provider reads advertise one more week than the documented/observation surface.

**Fix.** Unify `weekCount`, horizon and published contract.

- **Positive regression:** Both reads show the documented count.
- **Negative regression:** Beyond-horizon bookings return `CONTRACTOR_UNAVAILABLE`.

**Evidence class:** source-verified.

---

## SP-BELOW — Medium: Below-quote offered rate rejected only on future bookings

**Where.** Future branch `hire-contractor.ts:526-543`; immediate branch `:682-687` echoes and ignores a lower offer.

**Impact.** No cash mint, but validation asymmetry is material agent friction.

**Fix.** Apply integer/≥quote validation on both branches while ignoring above-quote offers for pricing.

- **Positive regression:** At-or-above quote succeeds and below-quote fails on both paths.
- **Negative regression:** At-or-above quote succeeds and below-quote fails on both paths.

**Evidence class:** source-verified.

---

## SP-ROUND — Low: Quote rounds to whole cents, not `ceil(rateCents/10)`

**Where.** `commercial-helpers.ts#contractorRate:16-29` uses `Math.round`; republished by `machinery.ts:425-437`.

**Impact.** Up to 5¢/acre drift from the published dime rounding rule; quote and floor still share one authority.

**Fix.** Centralise the advertised rounding in `contractorRate`.

- **Positive regression:** Quote and floor agree.
- **Negative regression:** One-cent-below offers are rejected.

**Evidence class:** source-verified.

---

## SP-PENALTY — Low: `ContractorBooking.cancellationPenaltyCents` has no live reader

**Where.** `contractor-capacity.ts:277,393` computes it per crew-day; live charges use `cancellationPenaltyFromCostCents` (`hire-contractor.ts:646`, `machinery.ts:1947`, `coop-system.ts:487-491`, `observe-views.ts:2981`).

**Impact.** Inert field that can diverge from the authoritative forfeiture.

**Fix.** Drop or recompute from locked cost.

- **Positive regression:** All forfeiture paths read one locked-cost-derived value.
- **Negative regression:** All forfeiture paths read one locked-cost-derived value.

**Evidence class:** source-verified.

---

## SP-OBSSEED — Medium: Observation booking capacity uses hardcoded seed `farmbench`

**Where.** `observe-views.ts:2946-2952` hardcodes the seed for `remainingCapacityPct`; `:2969-2973` uses `options.seed`.

**Impact.** Non-default seeds can make observation disagree with the quote actually booked.

**Fix.** Use `options.seed ?? "farmbench"` at `observe-views.ts:2947`.

- **Positive regression:** Observation and market read agree for the same seed.
- **Negative regression:** Hardcoded value is absent.

**Evidence class:** source-verified.

---


## Resolved since the prior audit

- **Booked spray bound to gated application** — `coop-system.ts#boundSprayApplication:690-701` requires a completed `spray_field` order with matching field and `bookingId`; Night charges only after binding (`:1109-1120`) and never re-applies the chemical (`:770-775`). Evidence: `source-verified`.
- **Immediate productless hire refuses with enabling tool** — `hire-contractor.ts:990-1005` returns `ENABLING_TOOL_REQUIRED` naming `spray_field` when product/rate are missing. Evidence: `source-verified`.
- **Availability gate** — `hireContractorToolEntry.available = externalLaborAllowed` (`hire-contractor.ts:158`, `labour-management.ts:154-156`) plus `availableToolsForState:727-729`. Evidence: `source-verified`.
- **Night +2/−3 and forfeiture** — `coop-system.ts:501-559,1171-1198`. Evidence: `source-verified`.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.

- **Resolved:** Booked-spray application gate — `coop-system.ts#boundSprayApplication` requires a completed `spray_field` order with matching field and bookingId. Evidence: **source-verified**.
- **Resolved:** Immediate productless hire now refuses with `ENABLING_TOOL_REQUIRED` naming `spray_field`; availability gate is `externalLaborAllowed`. Evidence: **source-verified**.
- **Resolved:** Night +2/-3 and forfeiture — `coop-system.ts`. Evidence: **source-verified**.
- **SP-01 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`; the prior open claim no longer reproduces. Evidence: **source-verified**.


## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: Low quote-surface/rounding drift remains; no High or Critical finding is open. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.

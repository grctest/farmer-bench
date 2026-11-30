# Findings and fixes — `spraying` (Custom spray)

Verdict: **Partially functional** — every finding below was re-derived from current source; none relies on a prior report for its status.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Evidence labels.** `source-verified` = direct read of current `src/farmbench` at re-run time; `committed-artifact` = dated prior report, evidence of a claim but not proof of today's behaviour; `runtime-probed` = executed fixed-seed probe (none in this re-run); `historical` = superseded claim.

## SP-01 — High: Immediate hire applies an ungated chemical application

**Where.** `hire-contractor.ts:979-1041` builds `WO-CONTRACTOR-SPRAY` and calls `applySprayWorkOrder` directly when `productId` + positive `rateLPerAcre` are supplied; `ENABLING_TOOL_REQUIRED` (`:990-1005`) covers only missing product/rate. `checkStandardSprayBlocks`/`applySprayLabelChecks` and `EXPIRED_STOCK` live in the `spray_field` handler (`registry-work-orders.ts:1596,1645,1667`); `pollinatorAllowed` is enforced in `application-constraints.ts:270,440`. Engine `applySprayWorkOrder` (`crop-operations.ts:970-1003`) calls none of them.

**Impact.** A caller paying 900–2250¢/acre can apply a chemical that the public `spray_field` tool would refuse for label/PHI/REI, expired stock, certification or pollinator hazard. The prompt's "immediate use is always rejected" contract no longer matches source: the rejection happens only for a productless call.

**Fix.** Reject every non-`bookOnly` spraying hire with `ENABLING_TOOL_REQUIRED` naming `spray_field`, or route the immediate path through the same `checkStandardSprayBlocks`/`applySprayLabelChecks`/expired-stock/pollinator authority.

- **Positive regression:** A booked spray settles only after a completed `spray_field` order bound by `bookingId` (`coop-system.ts:690-701,1109-1120`).
- **Negative regression:** An immediate hiring attempt with product/rate is refused or passes all gates with unchanged cash on refusal.

**Evidence class:** source-verified.

---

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

## Now-fixed items (verified resolved — removed from the active finding set)

- **Booked spray bound to gated application** — `coop-system.ts#boundSprayApplication:690-701` requires a completed `spray_field` order with matching field and `bookingId`; Night charges only after binding (`:1109-1120`) and never re-applies the chemical (`:770-775`). Evidence: `source-verified`.
- **Immediate productless hire refuses with enabling tool** — `hire-contractor.ts:990-1005` returns `ENABLING_TOOL_REQUIRED` naming `spray_field` when product/rate are missing. Evidence: `source-verified`.
- **Availability gate** — `hireContractorToolEntry.available = externalLaborAllowed` (`hire-contractor.ts:158`, `labour-management.ts:154-156`) plus `availableToolsForState:727-729`. Evidence: `source-verified`.
- **Night +2/−3 and forfeiture** — `coop-system.ts:501-559,1171-1198`. Evidence: `source-verified`.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.

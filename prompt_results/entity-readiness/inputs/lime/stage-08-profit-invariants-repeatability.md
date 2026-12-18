# Stage 8 — Profit, invariants and repeatability (`lime`)

**Result: not verifiable** (technical support **source-verified**, economics **not
established**). No runtime probe, no test command.

## Gate table

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | Purchase and application tools are exposed (Stages 2–3). |
| Reachable | pass | No hidden prerequisite beyond delivered inventory, kitted spreader, sub-ceiling pH, cash. |
| Executed | pass | Handlers, scheduler and Night settlement are source-live. |
| Effective | pass (technical) | pH, inventory, cash, ledger and NAV change through persisted state. |
| Observable/recoverable | pass | Status tools, notices, enabling tools and specific rejection codes. |
| Settled/durable | pass (technical) | `runTick` runs `assertSummaryInvariants` always and `assertStateInvariants` by default (`tick.ts:105-119`); postings are once-keyed. |
| Repeatable/economical | not probed | No fixed-seed 365-day lime-vs-control run and no lime payback lens; source-only arithmetic cannot prove success. |

## Evidence matrix

| Material claim | Source symbol | Evidence class | Verdict |
|---|---|---|---|
| Cash/inventory post once across purchase | `input-market.ts#placeInputOrder:921-975` and `#deliverDueInputOrders:1078-1116` (balanced pairs, lot-id uniqueness throw) | source-verified | confirmed |
| Application posts once per work order | `crop-operations.ts#applyLimeWorkOrder:753-772` (debit `fertilizer` = credit `inventory`); `crop-completion.ts:1763-1764` | source-verified | confirmed |
| Ledger at-most-once helper | `engine/ledger.ts#postLedgerEntry:150` | source-verified | confirmed |
| NAV includes inventory and prepaid exactly once | `scoring.ts#collectRawSums:771-775`, `:812-814`; `scoreFarmRun:1291`, `computeNav:1032`, `forcedLiquidationNav` | source-verified | confirmed |
| Invariants hold across a tick | `tick.ts#runTick:83-120` calls `assertSummaryInvariants` then `assertStateInvariants`; `state/invariants.ts#assertStateInvariants:127` covers lime effect/order shape | source-verified | confirmed |
| Lime status/clock persists across year boundary | `foundation-seams.ts#LimeIncorporationState:213-218`; `soil-grading.ts#limeStaleStatus:432-494` uses `yearIndex` | source-verified | confirmed |
| Second season path is structurally supported | reservations released by terminal orders (`registry-work-orders.ts#reservedInventoryQuantity:389-407`); work-order ids sequence-based | source-verified | confirmed |
| Editable-tech economics not evidenced | `runner/lifecycle-drivers-environmental.ts#V6_PERSONA_LENSES` — no lime lens; `docs/reference/scripted-year-baseline.json` carries no lime counterfactual | source-verified / committed-artifact | finding L-6 |
| Opening pH gives no immediate sufficiency headroom | `engine/scenario.ts:109` `ph: 6.5`; `soil.ts#phQualityFactor:754-763` returns 1 for `[6,7]`; `LIME_NEUTRAL_PH = 6.8` | source-verified | economic caveat |
| Stale rule cannot fully mature in one horizon | `soil-grading.ts#LIME_STALE_SEASONS:386` =3, `#LIME_STALE_DAYS:388` =1095; within-horizon window `#LIME_STALE_DAYS_WITHIN_HORIZON:397` =274; `paybackBeyondHorizon` at `:447-453` | source-verified | confirmed |

## Complete trace

- **Public tool/action & schema:** purchase `order_input`, application `apply_lime`,
  optional `variable_rate_apply`, reads `get_nav_breakdown`/`get_observation`.
- **Registration / availability:** per Stages 2–3.
- **Handler / engine mutation / scheduler:** per Stages 2–4; all mutation settles through
  `crop-completion.ts` / `input-market.ts` and the finance Night composer.
- **Persisted state & invariants:** `runTick` (above); `assertStateInvariants` called by
  tick and production verifiers; `assertNavBreakdownReconciles` in scoring.
- **Observation/alert:** `get_nav_breakdown`, seasonal recap, lime staleness advisory.
- **Ledger/NAV settlement:** balanced postings; `environmentalQualityBreakdown` includes
  soil-quality and lime-staleness drag; `terminalSettlementPosting` only on forced basis.
- **Evidence class:** source-verified for all structural claims; committed-artifact for
  the published baseline schema/seed set; **no runtime-probed claim**.

## Reconciliation arithmetic (source-derived, not a proof of runtime success)

- Catalog lime price: 3,500 cents/`t` (`soil_amendment.json#lime`).
- A 2 t/ac pass on a 40-acre field = 80 t = 280,000 cents (2,800 USD) at list, subject
  to supplier standing/shock price multipliers (`input-market.ts:800-813`).
- pH response: `applyLime` shift `min(1, 2/2) = 1`, so an acidic field moves to 6.8 and
  `phQualityFactor` moves from as low as 0.7 (pH 5) to 1.0.
- At the canonical opening pH 6.5, `phQualityFactor` is already 1: zero immediate
  sufficiency gain, so a fresh lime purchase cannot be justified by pH alone on the
  opening state. Seasonal acidification can change this, but the delta and its price
  were not re-probed.
- No lime payback lens or fixed-seed lime counterfactual exists in the committed
  artifacts, so **entity profitability is not established** — neither generic reference
  profitability nor one seed is claimed for lime.

## Notes / open items

- **L-6 (Low):** economics not evidenced; add a lime-payback lens/counterfactual if the
  entity is to be declared economically viable.
- **L-10 (Low):** the within-horizon staleness constant is 274 days in source, not the
  `round(1.5×365)` value stated in `lat.md/crops.md:19`; the doc should be corrected
  (no source change needed).

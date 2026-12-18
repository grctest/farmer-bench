# lime — FarmBench individual-entity readiness audit

Input: `lime` (Lime, catalog price). Prompt: `prompts/plan-prompt/input-03-lime.md`.
Audit mode: **source-verified**, current `src/` and current `lat.md/` (non-test docs)
only. No test command, check chain, live provider, or dispatcher probe was run.

## Persona / evidence record

- Fixed seed: `1` (declared for any evidence used; not re-probed).
- Ruleset: `realism_v1` (canonical opening `standard`).
- Horizon: 365 days / 1,460 ticks.
- Evidence classes used: **source-verified** (current source), **committed-artifact**
  (checked-in `docs/reference/tools/*.json` schemas), **historical** (prior report in
  this folder, leads only). **runtime-probed: none** — no fixed-seed dispatcher probe
  was authorized, so no claim of runtime success is made.

## Overall verdict

**Partially functional.**

- **Technical support:** the lime loop is live end to end — one catalog-backed product,
  one `apply_lime` registration, a catalog-priced purchase with next-morning delivery,
  spreader/hopper/pH-ceiling-gated booking, real pH mutation at settlement, a live
  tillage-incorporation path, staleness and sufficiency reads, and balanced ledger +
  NAV postings that survive `runTick`. The remaining defects are a rate-independent
  incorporation credit, a booking/settlement pH-disclosure mismatch, a doc/constant
  drift, and an alkaline-side pH inversion.
- **Economic viability:** **not verifiable**. No fixed-seed lime-vs-control payback was
  re-probed, and no lime payback lens exists in the committed persona-lens registry.
  At the canonical opening pH 6.5, `phQualityFactor` is already 1, so a fresh lime
  application has no immediate sufficiency gain to price.

## Stage index (section 3)

| # | Stage | Result | Document |
|---|---|---|---|
| 1 | Identity and catalog | fully functional | [stage-01-identity-and-catalog.md](stage-01-identity-and-catalog.md) |
| 2 | Purchase and inventory | fully functional | [stage-02-purchase-and-inventory.md](stage-02-purchase-and-inventory.md) |
| 3 | Application mechanics | partially functional | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) |
| 4 | Best and worst use | partially functional | [stage-04-best-and-worst-use.md](stage-04-best-and-worst-use.md) |
| 5 | Enterprise interaction | fully functional | [stage-05-enterprise-interaction.md](stage-05-enterprise-interaction.md) |
| 6 | Observation and alerts | fully functional | [stage-06-observation-and-alerts.md](stage-06-observation-and-alerts.md) |
| 7 | Failure modes and recovery | fully functional | [stage-07-failure-modes-and-recovery.md](stage-07-failure-modes-and-recovery.md) |
| 8 | Profit, invariants and repeatability | not verifiable (technical support verified) | [stage-08-profit-invariants-repeatability.md](stage-08-profit-invariants-repeatability.md) |

[stages.md](stages.md) is a compact gate index. [findings-and-fixes.md](findings-and-fixes.md)
carries the ranked findings, exact fixes and regressions, including
**Resolved since prior audit**. [verification.md](verification.md) records what was
and was not verified.

## Findings at a glance

| ID | Severity | One-line finding |
|---|---|---|
| L-1 | Medium | Till incorporation applies a fixed 20% pH step, not the booked rate; pending record stores no rate. |
| L-9 | Low | Booking `expectedPhDelta` uses `max(0.05, rate×0.3)`; settlement uses `rate×0.3` with no floor. |
| L-3 | Low | Catalog unit is `t` and consumed as `t` everywhere; provenance note still says the ton conversion is unresolved. |
| L-10 | Low | `lat.md` says `LIME_STALE_DAYS_WITHIN_HORIZON` is `round(1.5×365)`; source is `round(365×0.75)`. |
| L-11 | Low | Liming a field at pH 6.8–7.0 passes the ceiling gate but `applyLime` moves pH *down* toward 6.8. |
| L-6 | Low | No fixed-seed lime payback evidence or payback lens; economics not established. |

Counts: **0 Critical, 0 High, 1 Medium, 5 Low.**

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/products/soil_amendment.json#lime` (one of five).
- `src/farmbench/catalog/products.ts#ProductCatalogSchema`, `#loadProductCatalog`.
- `src/farmbench/tools/registry/field-work.ts#apply_lime` (one registration, order 16.5).
- `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder`,
  `#createLimeVraWorkOrders`, `#LIME_HOPPER_CAPACITY_KG`, `#LIME_PH_CEILING`.
- `src/farmbench/engine/soil.ts#applyLime`, `#phQualityFactor`, `#LIME_NEUTRAL_PH`,
  `#PH_OPTIMAL_BAND`.
- `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder`,
  `#applyFieldOperationCompletion` (till incorporation).
- `src/farmbench/engine/soil-grading.ts#limeStaleStatus`,
  `#LIME_STALE_DAYS_WITHIN_HORIZON`, `#LIME_STALE_SEASONS`.
- `src/farmbench/engine/input-market.ts#placeInputOrder`, `#deliverDueInputOrders`.
- `src/farmbench/tools/tool-codes.ts#LIME_AGRONOMIC_WINDOW_CLOSED` (now registered).

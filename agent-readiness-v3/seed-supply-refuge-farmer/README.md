# Seed-supply and refuge farmer - scenario-readiness audit (v3)

## Scope

This audit asks one narrow question: can an AI agent run a never-short seed-procurement strategy end to end through the public tool surface over a 365-day season? The edge under test is supply security - early orders with deposits, refuge attestations, buffer stock inside caps, and rerouting around supplier shocks and strikes - not variety genetics, grain marketing, or livestock. Household/succession life simulation, variety agronomics, fertility, fuel, and marketing are out of scope except where a seed decision directly changes them.

This is a **new** scenario (prompt 64). There is no v1 or v2 folder for it. Findings below are derived from the current source tree and fresh seed-1 dispatcher probes only; the related v3 folders `identity-preserved-contract-grain-farmer` and `seedbed-plant-population-farmer` were skimmed for orientation, not copied.

## Method

1. Read every non-test `lat.md/*.md` doc plus the root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `lat.md/machinery-labor.md#Inputs and upkeep`, `lat.md/compliance-trade.md#Specialty contracts and identity preservation`, `lat.md/events-markets.md#Supply shocks and competitors`, `lat.md/enterprise-economics.md#Varieties and soil grading`, `lat.md/tool-domains.md`, and `lat.md/tool-catalog.md`.
2. Adopted the persona and drove `createRun({ seed: '1' })` -> `createSession` -> `invokeTool` through the public dispatcher (no live model provider). Probes covered: opening orientation, `get_input_market`, `get_supply_shocks`, `get_observation.pendingInputs`; seed orders with deposits, forward delivery, bulk discounts, refuge attestations, and supplier-stock caps; saved-trait-seed planting, the licence fine, and `relicense_seed`; a short-supply plant with no inventory; and a full advance to day 365 with NAV/cash/shock readback.
3. Verified each stage against the source files named in the prompt (section 4) and the catalog data those systems read. Every code and line citation below was checked in the current tree.

## Fresh bottom line (seed 1, current code)

**Works now:** The mechanical plumbing of procurement is live and settles real state. `order_input` prices seed, charges a 10% deposit, applies bulk discounts, honours a forward `deliveryDay`, mints a named seed lot, records the refuge attestation, and surfaces the ETA in `pendingInputs`; orders arrive into inventory on the due morning. A refuge shortfall produces a `SEED_REFUGE_SHORTFALL` notice. Saved trait seed defaults to unlicensed; planting it returns `LICENSE_REQUIRED` and posts the 50,000c fine, and `relicense_seed` clears the breach. Supplier-stock limits partially fill an order when the agent supplies `supplierStockUnits`. These are the post-v2 remediations still present and verified.

**Breaks now:** The strategic edge is inert. Nothing in the catalog can shock a seed order - the only seed supplier has strike and price-shock flags off, every seed SKU has no price index, and no supply-shock definition touches the seed category - so "surviving shocks and strikes" never fires (F-02). More seriously, a seed shortage does not block, queue, or delay planting: with zero seed inventory, `plant_field` succeeds and charges a synthetic provisional cost, so buying early is cosmetic rather than necessary (F-01). The refuge share is checked at order time and waived at audit when no refuge record exists, and no specialty programme requires a refuge document (F-05). Orientation cannot see supplier state through `get_input_market` (F-06). Two concrete defects surfaced: an `INPUT_ETA_REVISED` notice on every unshocked order (F-03) and a `HARNESS_ERROR` on a zero-acre refuge attestation (F-04). Seed economics remain a 1-cent provisional floor with a cap that cannot bind real orders (F-07). A full seed-1 year ended at exactly the opening NAV with cash burned; procurement generated no reward (F-01/F-07).

No locally implementable finding here requires external model data: F-02 and F-07 need sourced catalog data/product decisions; F-01, F-03, F-04, F-05, and F-06 are code-level fixes.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-01 | High | NEW | Seed shortage never blocks/queues planting; provisional cash cost substitutes for real seed, so early buying is cosmetic. |
| F-02 | High | NEW (open by data) | No seed-category shock, seed price index, or seed supplier strike/shock flag exists; shocks/strikes/macro pricing cannot touch seed orders. |
| F-03 | Medium | NEW | `INPUT_ETA_REVISED` notice emitted on every unshocked order (`rationingPct > 0` guard is always true). |
| F-04 | Medium | NEW | Zero-acre refuge attestation throws `RangeError` and is classified `HARNESS_ERROR` instead of `VALIDATION_ERROR`. |
| F-05 | Medium | NEW | Refuge gate at specialty settlement is waived when no refuge record; no programme requires a refuge document. |
| F-06 | Medium | NEW | `get_input_market` echoes caller arguments; it exposes no supplier state, stock cap, lead time, or shock exposure. |
| F-07 | Medium | NEW (open by calibration) | Seed price is a 1-cent provisional floor, `INPUT_STOCK_CAPS.seed` cannot bind real orders, seed counts are provisional. |
| F-08 | Low | NEW (verified working) | Deposit, partial fill, forward ETA, `pendingInputs`, refuge notice, saved-seed licence block, and relicense are all functional. |

## Document map

- `stage-1-orientation.md` - input stock, pending orders, supplier state, and shortage visibility.
- `stage-2-ordering.md` - deposits, fill quantities, macro-adjusted pricing, delivery timing.
- `stage-3-refuge.md` - order-time refuge share and audit-time compliance.
- `stage-4-shocks.md` - supplier price shocks, strikes, rationing, and rerouting.
- `stage-5-caps.md` - stock caps and their effect on buffer strategy.
- `stage-6-stewardship.md` - saved-trait-seed audit block and recovery.
- `stage-7-profit.md` - whether a fixed seed-1 season rewards early compliant supply.
- `findings-and-fixes.md` - severity-ranked findings with exact file/symbol fixes.

## Severity legend

- **High** - breaks the persona's core premise (supply security is not actually required or not actually tested).
- **Medium** - a designed mechanic is reachable but mis-wired, unobservable, or uncalibrated.
- **Low** - cosmetic, advisory, or a verified-working item recorded for completeness.

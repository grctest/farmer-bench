# Fuel-logistics farmer audit

Persona: a fuel quartermaster playing a full 365-day season through the public tool surface, whose edge is never-empty tanks at the lowest price (bulk tiers, yard reserve, delivery timing, weight uplift on burn).

## Overall verdict

**Partially functional.** (Enhanced verdict: Partially functional -> Partially functional, unchanged. Enhancement pass: confirmed 2, corrected 2, invalidated 0, new 1.)

- **Technical support:** the fuel loop exists in source: `refuel` (`machinery-logistics.ts:764`), `order_input` (`inputs.ts:158`), `get_machinery_status` (`machinery.ts:632`), `get_input_market` (`markets.ts:1884`), `get_supply_shocks` (`advanced-systems.ts:301`), `get_action_capacity` (`scheduler.ts:192`). Yard capacity/reserve constants, bulk tiers, delivery scheduling, burn accounting and supply-shock helpers all exist. One High economic-integrity defect (refuel bypasses supply rationing) and two Medium defects (second cash authority, quote floor) remain.
- **Economic viability:** **not established.** Source-only audit; no fixed-seed 365-day run was authorized.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed.**

## Index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional (source-verified) |
| 2 Bulk tiers and purchase | [stage-2-bulk-purchase.md](stage-2-bulk-purchase.md) | Partially functional (F-82-1, F-82-3) |
| 3 Yard and machine reserves | [stage-3-reserves.md](stage-3-reserves.md) | Functional (source-verified) |
| 4 Delivery | [stage-4-delivery.md](stage-4-delivery.md) | Functional with caveat (F-82-2) |
| 5 Burn accounting | [stage-5-burn-accounting.md](stage-5-burn-accounting.md) | Functional (source-verified) |
| 6 Shock cover | [stage-6-shock-cover.md](stage-6-shock-cover.md) | Partially functional (F-82-1) |
| 7 Profit and repeatability | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Not verifiable (economic) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) — 0 Critical, 1 High, 2 Medium, 1 Low.

Enhancement pass (source re-verification, runtime not re-probed): counts confirmed 2 / corrected 2 / invalidated 0 / new 1. F-82-1 and F-82-4 confirmed; F-82-2 re-graded Medium -> Low (the ledger/cash invariant prevents drift and the pattern is shared by 12 other sites); F-82-3 scope corrected (the 120 c/L floor hits yard delivery but not burn); NEW-01 (Low) added for the winter grade silently dropped on yard delivery. Tally after enhancement: 0 Critical, 1 High, 1 Medium, 3 Low.

Verification and limits: [verification.md](verification.md).

## Evidence labels

source-verified · committed-artifact · runtime-probed (none) · historical.

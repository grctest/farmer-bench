# 07 — Repeatable and economical

Question: can a second cycle/season work, do guard paths fail safely, and can a fixed-seed 365-day run reach terminal state without harness faults? Technical support and economic viability are reported separately.

## Repeatability across a second season

- `neighbour-orchard`'s standing is persisted in `state.neighbours[]` and mirrored in `state.reputation.counterparties['neighbour:neighbour-orchard']`; neither has an annual reset. A second year starts from the persisted terminal standing, band and complaint count.
- `adjustNeighbourStanding` records `lastInteractionYearIndex` and day-of-year, so a year-2 interaction is distinguishable.
- The 7-neighbour catalog is re-seeded only by a new `buildStartingState` (a new run). A continuing/second-season state keeps the mutated neighbour list.
- The complaint record window is bounded to 64 per neighbour; older records roll off, so the store is repeatable without unbounded growth.

## Guard paths

| Guard | Outcome | Fails safely? | Class |
|---|---|---|---|
| Unknown neighbour id | `UNKNOWN_NEIGHBOUR` (or `UNKNOWN_PROJECT` for product), no state change | yes | source-verified |
| Unknown product | `UNKNOWN_PRODUCT` | yes | source-verified |
| Non-integer/zero quantity | `VALIDATION_ERROR` | yes | source-verified |
| Insufficient cash on buy | `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` | yes | source-verified |
| Insufficient inventory on sell | `INSUFFICIENT_INVENTORY` | yes | source-verified |
| Replayed complaint (same id/day/kind/magnitude) | `replayed: true`, `appliedStandingDelta: 0` | yes | source-verified |
| Magnitude outside 0.5..1.5 | clamped; raw value in `ignoredArgs` | yes | source-verified |
| Duplicate open equipment loan | `MACHINE_ON_LOAN` | yes (tool level) | source-verified |
| Return unknown/reused loan | `UNKNOWN_LOAN` | yes | source-verified |
| `respond_to_complaint` unknown notice | `UNKNOWN_NOTICE` | yes | source-verified |
| Wrong neighbour on response | `NEIGHBOUR_MISMATCH` | yes | source-verified |
| Insufficient cash on mitigation | `INSUFFICIENT_FUNDS` with `borrow_operating_line` | yes | source-verified |
| Donation to a farm neighbour | `INVALID_COUNTERPARTY` with valid kinds and `get_community` | yes | source-verified |

## 365-day terminal-state check

**Not verified.** No fixed-seed public-dispatcher probe was run (no operator authorization), so this audit does not claim that a 365-day/1,460-tick run reaches terminal state without harness faults, nor that no invariant fires across a full season. The report only establishes source-level defects and arithmetic impossibilities.

## Technical support vs economic viability

**Technical support** is partially functional: discovery, trade, complaint, response, observation and NAV exist and are state-derived; the blocking defects are the lack of a working "borrow" branch, the field/direction errors in the drift seam, the bare-id reputation answer, and the schema rejections.

**Economic viability** is not demonstrable from source, and the source shows two economics-breaking holes in the same tool group:

1. **Equipment-share mint (OR-01, Critical).** `share_equipment` lends a machine for up to 5,000c, `return_equipment` returns it instantly and grants +5 standing. Repeating the cycle in one phase is bounded only by the round budget; cash and standing accumulate without any capacity cost (`onLoanTo` is never read by the scheduler). A 40-round day could mint ~200,000c in fees alone, plus standing to 100 in ten cycles.
2. **Neighbour round-trip (OR-07, Critical).** `trade_with_neighbour` buys and sells the same non-bushel product at base price × the same neighbour's standing multiplier. At standing 100: buy 0.95×, sell 1.05× → ~10.5% per round trip, and each leg raises standing. This is unbounded with capital.

These are source-derived from the formulas and handler code; they are not runtime results. Even setting them aside, the orchard's legal standing effect is small relative to a farm's income (a complaint is -6 to -9 standing → 1.2–1.8c per $1.00 of trade), so the "economic radical" of the entity is modest; the prompt's requirement that economics be reported separately is respected here: no generic reference profitability is assumed for this entity.

## Stage 7 verdict

A second season will retain orchard standing and the tool guards fail safely with specific codes. Full-year terminal-state support is **not verifiable** without a dispatcher probe. The entity's economic path is undermined by the unbounded share/return mint and the neighbour round-trip, so economic viability is not established.

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Second cycle/season works | yes in source (standing persists; no annual reset) | source-verified |
| Guard paths fail safely | yes for id/quantity/cash/inventory/duplicate/no-complaint cases | source-verified |
| Fixed-seed 365-day run reaches terminal state | **not re-probed** | not verified |
| Entity profitability | **not established**; source exploits dominate | source-verified arithmetic |
| Technical support reported separately | yes | — |
| Economic viability reported separately | yes — not verified, with source-proven exploits | — |

# Seed-supply and refuge farmer — agentic readiness audit

Narrow strategy: a **seed buyer** whose edge is supply security (early orders with
deposits, refuge compliance, buffer stock inside caps, rerouting around supplier
shocks/strikes, trait stewardship). This audit asks whether that procurement tech
tree works end-to-end through the public tool surface over a 365-day season.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

- **Technical support: Partially functional.** The order → delivery → seed-inventory
  → planting loop is implemented and source-traced end to end. The refuge
  enforcement loop is *inert*: no programme declares a refuge document, so the
  order-time and planting-time refuge gates can never activate on real state.
- **Economic result: Not verifiable.** Committed-artifact/source arithmetic only; no
  fixed-seed 365-day run was re-probed, so persona profitability is not established.
  Neither seed 1 nor generic reference profitability proves this persona.

## Enhancement pass

Re-verified against current `src/farmbench` (source-only; runtime not re-probed):
4 confirmed (M-64-2, M-64-3, L-64-1, L-64-2), 0 corrected, 0 invalidated, 0 new.
M-64-2's fix was improved: the persisted refuge lookup is max-over-all-lots, so
activating the gate would still let one compliant lot cover later orders. See
[findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Fixed evidence setup

| Item | Value |
| --- | --- |
| Seed | 42 |
| Ruleset | current ruleset |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Livestock detail | standard (where livestock reads appear) |
| Runtime | **not re-probed** (no dispatcher probe authorized) |

## Stage index

| Stage | Document | Status |
| --- | --- | --- |
| 1 | [stage-1-orientation.md](stage-1-orientation.md) | Source-supported; runtime not re-probed |
| 2 | [stage-2-ordering.md](stage-2-ordering.md) | Implemented; runtime not re-probed |
| 3 | [stage-3-refuge.md](stage-3-refuge.md) | **Inert** (no refuge programme) |
| 4 | [stage-4-shocks.md](stage-4-shocks.md) | Implemented; runtime not re-probed |
| 5 | [stage-5-caps.md](stage-5-caps.md) | Supplier-side only |
| 6 | [stage-6-stewardship.md](stage-6-stewardship.md) | Implemented; runtime not re-probed |
| 7 | [stage-7-profit.md](stage-7-profit.md) | Economic not established |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Evidence classes

Every claim is labelled **source-verified** (file:line in current `src/farmbench`),
**committed-artifact**, **runtime-probed**, or **historical**. Nothing here is
runtime-probed. Source arithmetic can prove an impossibility; it cannot prove a
dispatcher path succeeds.

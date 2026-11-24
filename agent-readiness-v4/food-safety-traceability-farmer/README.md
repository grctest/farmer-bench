# The food-safety and traceability farmer — agentic readiness audit (v4)

## Scope

Fresh re-analysis of one narrow persona: a saleability guardian whose edge is clean product — passing residue tests, respecting withdrawal periods and keeping lot lineage complete so no sale is blocked. In scope: all seven stages in prompt §3 (orientation, treatment discipline, residue testing, traceability, sale gates, evidence, profit) and the four-phase/365-day public tool surface. Ration formulation, breeding, housing, price strategy, home life and succession are out of scope except where a saleability decision changes them.

## Method

- Read the prompt in full, then the v3 `README.md` and `findings-and-fixes.md` for this scenario and v3 stage docs as needed. v1/v2 had no folder; v3 was the baseline; a v2 certified-organic audit was context only in v3.
- Consulted `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2/Final, V3 sweep, V3 findings remediation, persona sections) to learn which v3 findings were fixed after v3.
- **Every v3 finding was re-derived against CURRENT source** by opening the cited `src/...` files. Post-v3 fixes confirmed directly: traceability now requires origin, caller `withdrawalTicks:0` is clamped/rejected, a public `record_chain_audit` tool exists, and published profitability flags are verified bidirectionally against recomputed profit (2/3 profitable, seed 1 unprofitable).
- **v3 fixed-seed probes were NOT re-run in v4 (source-verified, runtime not re-probed).** v3 residue-lot probes were harness fixtures; this audit relies on current source plus the recorded fix history and fabricates no probe result.

## Fresh bottom line

The enforcement core remains live and the v3 premise-level defects are repaired: **traceability is no longer cosmetic** — `traceabilityComplete` now requires a resolvable origin (`src/farmbench/engine/food-safety.ts:182-204`) and `FinishedGoodSaleBlock` returns `TRACEABILITY_INCOMPLETE` (`:206-222`) — **FS-2 FIXED**. Caller-trusted withdrawal is closed: the handler rejects `WITHDRAWAL_TOO_SHORT` and clamps with `Math.max(...)` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:956,1009,1018-1022`) — **FS-1 FIXED**. A public `record_chain_audit` tool now exists (`src/farmbench/tools/registry/foundation.ts:151-153,712,752`), so food-safety duties can be stamped — **FS-3 FIXED (residual: `chainAuditReport` still has no cash/score consumer)**. Published profitability flags are verified bidirectionally against recomputed profit (`scripts/check-reference-year.ts:13,40-55`; `docs/reference/scripted-year-baseline.json:14-44`): 2/3 profitable, seed 1 −478,835¢ `profitable:false`, seeds 2–3 +945,707/+1,469,650¢ `true`. **FS-7 PARTIAL** — seed 1 is unprofitable and no saleability-specific band exists.

Still open: residue is evaluated before the quarantine gate (`registry-livestock-sales.ts:424` vs `:456`) — FS-4; treatment/withdrawal orientation is thin (FS-5); meat/egg withdrawal blocks are probabilistic (FS-8); there is no proactive quarantine action (FS-6); verification checks remain gated behind work orders, machines and operators (FS-9); and residue fines are conditional on available cash (FS-10). Post-v2 settled-value/caller-price/dry-run fixes (RES-1) remain intact.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| FS-2 | High | FIXED | Traceability now requires origin; `TRACEABILITY_INCOMPLETE` sale block exists. |
| FS-1 | Medium | FIXED | `WITHDRAWAL_TOO_SHORT` + clamp close the withdrawal bypass. |
| FS-3 | Medium | FIXED (residual) | `record_chain_audit` tool added; report still advisory. |
| FS-4 | Medium | still-open | Residue test runs before the quarantine gate. |
| FS-7 | Medium | PARTIAL | 2/3 profitable (seed 1 unprofitable); flags verified bidirectionally; no clean-product band. |
| FS-5 | Low | still-open | `get_herd_status` omits treatments/withdrawal; no residue read tool. |
| FS-8 | Low | still-open | Meat/egg withdrawals only probabilistically blocked. |
| FS-6 | Low | still-open | No proactive quarantine action. |
| FS-9 | Low | still-open | `verify_field` gated behind work order + machine + operator. |
| FS-10 | Low | still-open | Residue fine only posted when cash suffices. |
| RES-1 | Info | FIXED | Post-v2 caller-price rejection, settled-value sales, dry-run preview intact. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Withdrawal clocks, treatment records, lineage reads |
| [stage-2-treatment-discipline.md](stage-2-treatment-discipline.md) | Treatment precision and withdrawal clamp |
| [stage-3-residue-testing.md](stage-3-residue-testing.md) | Seeded residue outcomes and fines |
| [stage-4-traceability.md](stage-4-traceability.md) | Lot identity and origin chain |
| [stage-5-sale-gates.md](stage-5-sale-gates.md) | Withdrawal/quarantine/residue/inspection gates |
| [stage-6-evidence.md](stage-6-evidence.md) | Chain audit and verification evidence |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed economics, published flags and the seed-1 gap |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and closed v3 items |

## Severity legend

- **High** — a core premise of the strategy is unimplemented or unenforceable.
- **Medium** — a mechanic is gameable, mis-ordered, or gives no payoff to intended behaviour.
- **Low** — observability gap, reachability friction, or advisory-only residual.
- **FIXED / still-open** — v3 status re-derived against current source; residual noted where wiring landed. All claims source-verified; runtime not re-probed in v4.

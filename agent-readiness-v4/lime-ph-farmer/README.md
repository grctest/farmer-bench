# The lime-and-pH farmer — agentic readiness audit (v4)

## Scope

Fresh re-analysis of one narrow persona: a pH manager whose edge is correction — testing soil, applying stale-aware lime, using variable-rate lime where it pays and verifying sufficiency gains. In scope: all seven stages in prompt §3 (orientation, testing, recommendation, application, sufficiency, cost control, profit). N rates, pests, irrigation, marketing, home life and succession are out of scope except where a pH decision directly changes them (`prompts/58-lime-ph-farmer.md` §5).

## Method

- Read the prompt in full; read `agent-readiness-v3/lime-ph-farmer/README.md` and `findings-and-fixes.md` fully plus v3 stage docs. v1/v2 had no folder for this persona; v3 was the baseline. The v2 `precision-agronomy-farmer` reference items in v3's last section were consulted as context only.
- Consulted `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2/Post-v2/Final, V3 sweep, V3 findings remediation). The v3 local fixes list does not name lime; the only shared item is the published-profitability-flag verification.
- **Every v3 finding was re-derived against CURRENT source** by opening cited `src/...` files and verifying symbols/callers. v1/v2/v3 fixes were consulted, never trusted blindly.
- **v3 fixed-seed probes were NOT re-run in v4 (source-verified, runtime not re-probed).** No pH A/B or zone-lime crash probe was repeated; claims rest on current source and the committed reference gate.

## Fresh bottom line

Most of the v3 lime blockers are repaired. Zone-scoped lime no longer crashes: `assertStateInvariants` now allows finite fractional `workOrders.*.acres` (`src/farmbench/engine/state/invariants.ts:946-966`), fixing LIME-2. Acidic soil is reachable: `createSoil` now seeds pH 5.7-5.9 (`src/farmbench/engine/soil.ts:179-184`) and is used by land purchase/lease (`src/farmbench/tools/registry/land-auctions.ts:67`, `src/farmbench/tools/registry/leases.ts:183,295,624`) — LIME-1 FIXED with the residual that the canonical opening remains a limed loam at pH 6.5 (`src/farmbench/engine/scenario.ts:45-55`). `get_management_zones` now reads both zone seams (`src/farmbench/tools/registry/advanced-systems.ts:1629`) — LIME-7 FIXED. Lime recommendations now persist as `RX-LIME` t/ac prescriptions from soil tests (`src/farmbench/engine/soil-variable-rate.ts:556-574`) — LIME-4 FIXED (partial). Published profitability flags are verified **bidirectionally** against recomputed profit (`scripts/check-reference-year.ts:13,40-55`), but the reference is only **2/3 profitable** (seed 1 −478,835¢ `profitable:false`; seeds 2–3 +945,707/+1,469,650¢ `true`) — LIME-5 is **PARTIAL**, not FIXED.

Still open: `variable_rate_apply` with `productId:'lime'` still writes an `lb/ac` "applied" prescription with no ledger/inventory/`applyLime` (LIME-3); pH remains absent from the main observation slice (LIME-6 residual); staleness still needs three seasons (LIME-8); spreader capability is still advisory (LIME-9); settlement still hardcodes the `lime` product id (LIME-10); and class drag is independent of pH (LIME-11).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| LIME-1 | Critical | FIXED (partial) | Acidic soil now reachable via buy/lease; canonical opening still neutral. |
| LIME-2 | Critical | FIXED | Fractional zone acres accepted by the invariant. |
| LIME-3 | High | still-open | VRA lime remains a soil no-op. |
| LIME-4 | High | FIXED (partial) | Per-zone lime prescriptions now persisted; no direct recommend tool. |
| LIME-5 | High | PARTIAL | Published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no pH band. |
| LIME-6 | Medium | FIXED (partial) | soilClass/limeStatus now in observation; pH still absent. |
| LIME-7 | Medium | FIXED | Zone reads see management zones. |
| LIME-8 | Medium | still-open | Three-season staleness cannot elapse in one year. |
| LIME-9 | Medium | still-open | Spreader capability is advisory only. |
| LIME-10 | Medium | still-open | Settlement hardcodes the `lime` product id. |
| LIME-11 | Low | still-open | Soil-class drag independent of pH. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | pH, class, lime history per field |
| [stage-2-testing.md](stage-2-testing.md) | Composite cost, conditions, turnaround, results |
| [stage-3-recommendation.md](stage-3-recommendation.md) | Variable-rate lime tons/acre from zones |
| [stage-4-application.md](stage-4-application.md) | Lime settling and staleness |
| [stage-5-sufficiency.md](stage-5-sufficiency.md) | pH factor converting nutrients into growth |
| [stage-6-cost-control.md](stage-6-cost-control.md) | Lime/testing/application spend vs gain |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed reward/punishment |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, fixes, closed v3 items |

## Severity legend

- **Critical** — blocks the strategy's core value or hard-crashes a run.
- **High** — a core stage is a no-op or the strategy is unprofitable.
- **Medium** — degraded observability, unreachable helper, or horizon limitation.
- **Low** — advisory or latent hazard.
- **FIXED / still-open** — v3 status re-derived against current source; residual noted. All claims source-verified; runtime not re-probed in v4.

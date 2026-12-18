# Stage 8 — Profit, invariants and repeatability

Verdict: **not verifiable** (source-only audit; no runtime probe permitted).
Evidence class: **source-verified** for the existence of the settlement and
invariant paths; **committed-artifact** for the 120-lens reference note. No
claim of a successful fixed-seed 365-day run is made.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed (E) | pass | Cost and yield consequences are published through tools/observation. |
| Reachable (R) | pass | Work-order and Night settlement paths are live in source. |
| Executed (X) | pass (source) | `weedCompletionCharges` posts once; `soilMemoryYieldFactor` prices yield drag. |
| Effective (F) | pass (source) | Seedbank changes grade/yield through `soilMemoryYieldFactor`; resistance/carryover gate actions. |
| Observable/recoverable (O) | pass | `weedRisk`, `weedLadder`, alerts. |
| Settled/durable (S) | pass (source) | `assertStateInvariants` + charge dedupe; year rollover keeps state. |
| Repeatable/economical (P) | **not verified** | No fixed-seed 365-day run; economics unmeasured (WS-03). |

## Evidence matrix

| Claim | Exact symbol / path | Evidence class |
|---|---|---|
| Weed cost posted once | `engine/agronomy.ts#weedCompletionCharges` L776–842; `engine/agronomy-charges.ts#settleAgronomyCharges` L83–107; `#weedChargeOrderTag` L740 | source-verified |
| Yield/grade consequence | `engine/yield.ts#soilMemoryYieldFactor` L366–381 (`1 − 0.15 × seedbank`, `1 − 0.1 × carryover`); called in `agronomy.ts` L1834 | source-verified |
| Invariants survive tick/year | `engine/state/invariants.ts#assertFieldChemicalState` L701–719; `#assertStateInvariants` L189; `engine/tick.ts#runTick` L117; `engine/clock.ts#advancePhase` L118–130 | source-verified |
| Fixed-seed weed lane exists but is proxy-only | `runner/lifecycle-drivers-environmental.ts#weedCareLens` L1643–1662, `#V6_PERSONA_LENSES` L1795–1799 (`CF-WEED-LOT` proxy) | source-verified |
| Committed reference artifact has no v6/proxy lanes | `lat.md/scoring.md` (120 published lenses, seed 3 fallback, no `v6-` ids) | committed-artifact |
| Seed-3 fallback path | `runner/scenario-library.ts#LENS_COUNTERFACTUAL_FALLBACK_SEED` ('3'), `#runV6PersonaCounterfactuals` | source-verified |

## Complete trace

- **Public tool/action + schema:** full loop is
  `scout_field` → `start_work_order(operation='weed')` → `activate_work_order`
  → Night settlement → `get_field_status`/`get_observation` → sale/harvest
  settlement. All are single-registered, provider-visible and schema-admitting
  (stages 1–7).
- **Registration/availability predicate:** unchanged across the two-season path
  (see stage 5).
- **Handler / engine mutation:** as traced in stages 2/4/5. The weed cost is a
  real `crop_protection`/`cash` posting; the seedbank's production consequence
  is the yield factor `soilMemoryYieldFactor` at L1834 (not a direct cash mint).
- **Scheduler/Night caller:** `engine/agronomy.ts#createAgronomySystem` L2213–
  2237; `engine/tick.ts#runTick` runs the standard system set each phase.
- **Persisted state/invariants:** `assertFieldChemicalState` enforces 0..1 for
  seedbank and carryover on every tick, including after the year boundary;
  work-order charge tags dedupe money movement.
- **Observation/alert:** `weedRisk` and `weedManagementAlerts` disclose the
  persisted state; the advisory projection is explicitly excluded from
  settlement (stage 3).
- **Ledger/NAV settlement:** charges post once; neither `projectWeedSeedbank`
  nor the proxy `weedCareLens` posts a ledger entry. NAV's soil bucket
  (`scoring.ts#environmentalQualityBreakdown`) prices soil N/P/K/compaction, not
  the seedbank scalar directly — the seedbank reaches profit through yield.
- **Repeatability / economics (separate results):**
  - *Technical support:* **established** — the loop is wired end to end in
    source, with specific rejections (stage 7) and a two-season carryover path
    (stage 5).
  - *Economic viability:* **not established** — no runtime 365-day run was
    performed; the only fixed-seed weed lane prices a synthetic `CF-WEED-LOT`
    proxy and is not published in the committed 120-lens artifact. Neither
    generic reference profitability nor one seed establishes entity
    profitability.
- **Guard paths:** failure/rejection paths enumerated in stage 7; out-of-stage
  and oversized weed passes refuse without a legal state change (except the
  documented seed-spread penalty at completion).
- **Exact source symbol:** `engine/yield.ts#soilMemoryYieldFactor`,
  `engine/agronomy.ts#weedCompletionCharges`,
  `engine/state/invariants.ts#assertFieldChemicalState`,
  `runner/lifecycle-drivers-environmental.ts#weedCareLens`.

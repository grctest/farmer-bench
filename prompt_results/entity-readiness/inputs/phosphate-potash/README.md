# Entity readiness audit — phosphate and potash fertilizer (`fertilizer-p2o5` / `fertilizer-k2o`)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** — the catalog product is priced from state, purchase and inventory are live, the nutrient/pH application mutates persisted soil, and the effect reaches yield/grade through live consumers. The documented expiry/incorporation guard rails are partly caller-declared. Economic viability: **Not verifiable** by source alone; no fixed-seed 365-day dispatcher run was executed and no runtime success is claimed.

For `fertilizer-p2o5 / fertilizer-k2o` the question is whether ONE catalog input is simulated end to end: identity -> purchase -> inventory -> application -> enterprise effect -> observation -> failure/recovery -> profit. All source-derived.

## Persona and evidence basis

Fixed seed: run seed is passed to `placeInputOrder` for shock/strike draws (tools/registry/inputs.ts:377-386) and is required by the inspection/Night paths where relevant. Ruleset: `standard`. Opening scenario: canonical opening; the product must be ordered through `order_input`. Horizon: 365 days / four phases. **No dispatcher probe, `bun test`, live provider or full check chain was run.** All behavioral claims are **source-verified**; no claim is **runtime-probed**.

## Stage index
1. [Stage 01 — Identity and catalog](stage-01-identity-catalog.md)
2. [Stage 02 — Purchase and inventory](stage-02-purchase-inventory.md)
3. [Stage 03 — Application mechanics](stage-03-application-mechanics.md)
4. [Stage 04 — Best and worst use](stage-04-best-worst-use.md)
5. [Stage 05 — Interaction with the enterprise](stage-05-enterprise-effect.md)
6. [Stage 06 — Observation and alerts](stage-06-observation-alerts.md)
7. [Stage 07 — Failure modes and recovery](stage-07-failure-recovery.md)
8. [Stage 08 — Profit, invariants and repeatability](stage-08-profit-repeatability.md)

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Results by gate (summary)

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | one catalog-backed entry; required args for `order_input` / `create_fertilizer_work_order` |
| Reachable | Pass | phase `M/A/E`, catalog product + supplier, cash and delivered-inventory gates |
| Executed | Pass | ledger posting + inventory decrement + work-order completion mutate state |
| Effective | Pass | persisted soil N/P/K or pH changes; live yield/quality read consumes them |
| Observable and recoverable | Partial | quotes/status disclose price/stock/soil; expiry/incorporation guards partly caller-declared |
| Settled and durable | Pass | cash/inventory post once; invariants checked each tick |
| Repeatable and economical | Not verifiable | no runtime season; economics not established for one seed |

## Top findings

- **F-I1 [High]** Product expiry is a caller-supplied label with an override, not persisted lot state
- **F-I2 [Medium]** Over-application has no hard upper-bound rate guard (rate is caller-chosen)
- **F-I3 [Medium]** Rate/price provenance is strong but `nitrogenRetentionFactor` is a guarded default parameter with no tool-level binding for N
- **F-I4 [Low]** Fallback schemas over-advertise ignored arguments on input/work-order tools

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. Stage documents carry the full tool -> schema -> handler -> engine mutation -> observation -> ledger/invariant trace.

# Stages 7–8: Failure modes, invariants, repeatability and profit

Setup: seed 42, current ruleset, standard diversified farm, 365 days. Runtime not re-probed.

## Stage 7 — Failure modes and recovery

| Failure | Guard | Source | Recoverable |
|---|---|---|---|
| Extreme same-mode resistance | `RESISTANCE_LIMIT` (`resistance >= 0.9`) | `field-work-resistance.ts:24`, `256-268` | yes: rotate mode / clean sprayer / scout |
| Stale or missing scouting | `ENABLING_TOOL_REQUIRED` (`SCOUT_REQUIRED`) | `field-work-resistance.ts:165-193` | yes |
| Below threshold | `BELOW_ACTION_THRESHOLD` | `field-work-resistance.ts:89-101`, `196-218` | yes |
| Hoe on non-row crop | `HOE_NON_ROW_CROP` | `registry-work-order-activation.ts:860-871` | yes |
| Over-large weed for mechanical | `WEED_TOO_LARGE_FOR_MECHANICAL` | `application-constraints.ts:931-939` | yes, spray |
| Insufficient cash | order queues; Night charge | `agronomy.ts:2156-2180` | partially |
| Blocked label | `LABEL_VIOLATION` | `field-work.ts:357` | yes |
| Duplicate application | Resistance gate throttles, no explicit dedupe | `field-work-resistance.ts:256-268` | partial |

Rejections are specific and return unchanged state.

## Stage 8 — Profit, invariants and repeatability

- Invariant: resistance is finite 0..1 (`invariants.ts:637-640`).
- Cost: `WEED_TOOL_ECONOMICS` / species charge settled once at Night
  (`agronomy.ts:770-812`, `2156-2169`).
- Efficacy consequence: resistance lowers pest quality
  (`agronomy.ts:1653`) and blocks sprays at the limit.
- Repeatability: spray resistance carries across seasons; mechanical resistance
  resets yearly (WR-04).

**Technical result: partially supported.** **Economic result: not verifiable from
source** (no probe; no committed reconciliation).

### Evidence matrix

| Item | Value | Evidence |
|---|---|---|
| Resistance gate | `field-work-resistance.ts:24`, `256-268` | source-verified |
| Scouting gate | `field-work-resistance.ts:120-219` | source-verified |
| Invariant | `invariants.ts:637-640` | source-verified |
| Settlement | `agronomy.ts:770-812`, `2156-2169` | source-verified |

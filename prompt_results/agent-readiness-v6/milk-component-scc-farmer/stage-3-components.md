# Stage 3 — Components (partially functional)

Fat/protein derivation and Class III settlement math are live; the advertised persisted-worker-skill factor has no caller.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `deriveMilkComponents` `dairy-operations.ts:577`, `milkComponentPricing` :727, `milkSettlementValueCents` :674 |
| Reachable | Pass | source-verified | called from collect and sell handlers |
| Executed | Pass | source-verified | `deriveMilkComponents` = base fat 3.2 + stage*0.8 − mastitis*0.15 − sccDrag, protein 2.9 + stage*0.25 − mastitis*0.08 − sccDrag/2, clamped |
| Effective | Pass | source-verified | `milkSettlementValueCents = round(max(0,collect)*max(0,netMultiplier))` |
| Observable | Pass | source-verified | `milkGrade` grade returned in sale data |
| Settled | Pass | source-verified | component multiplier applied once at sale |
| Repeatable | Pass | source-verified | deterministic from persisted components |

## Trace

`MILK_CLASS_III_BASE_CENTS_PER_CWT` is the midpoint of `CALIBRATED_DAIRY.classIiiBaseCentsPerCwt`. `milkSettlementMultiplier` combines component and SCC adjustments; `milkComponentPricing` wraps it and optionally multiplies by `skillFactor` clamped to [0.5, 1.25]. Repo-wide search found `skillFactor` only in `dairy-operations.ts` itself (declaration/use) and `task-assignments.ts` (different domain), with no caller in the milk collect/sale handlers — so the skill price effect is dead.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Component derivation and pricing | source-verified | `dairy-operations.ts#deriveMilkComponents` :577, `#milkComponentPricing` :727 |
| `skillFactor` has no caller | source-verified | grep: only `dairy-operations.ts` declares/uses it |

Finding: MC-02. No runtime probe.

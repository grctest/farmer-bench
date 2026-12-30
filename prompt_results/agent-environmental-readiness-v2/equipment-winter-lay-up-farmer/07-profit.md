# 07 — Profit

## Scope

Does a fixed-seed 365-day year reward proper lay-up and punish neglect, or is storage cosmetic?

## Expected contract

The payoff should be measurable within the benchmark horizon: an operator who watches the freeze, pays the storage prep, and returns machines to service should finish with more NAV than an operator who leaves them outside. The result should be attributable to the tool-driven action and the real cold-exposure difference, not to an automatic or synthetic state rewrite.

## What the runtime evidence shows

### Manual lay-up vs automatic neglect

The seed-1 winter-window probe (days 329–365) compared:

| Arm | Condition loss per machine | Cold notices | Repairs | Final NAV |
|---|---:|---:|---:|---:|
| Careful, manual lay-up on day 329 | 0.00% | 0 | 85,000c | 22,162,534c |
| Neglect, no manual action; automatic lay-up on day 330 | −4.96% | 10 | 85,000c | 21,740,324c |
| No shed, no manual action | −15.87% | 60 | 0c | 18,900,663c |

The careful arm beat the neglect arm by roughly 422,210 cents of NAV in this focused winter window. However, the neglect arm paid the same 85,000 cents in automatic storage on the next freezing night; its loss came from the single exposed night before the automatic pass. The no-shed arm shows that leaving machines unprotected is genuinely expensive, but the six-night cap then stopped further damage.

### The full-year measure was not completed

A complete 365-day whole-farm dispatcher run was not executed in this pass. The probe environment required about 98 seconds for a 10-day `advance_one_day` loop, making 365 days impractically long for this audit. The focused winter-window probe is therefore the economic evidence used here; it is not a substitute for a full-season leaderboard result.

### The published lens is not a valid profit test

`runLensCounterfactual('equipment-winter-lay-up-farmer', '1')` returned:

- careful NAV 22,215,899;
- control NAV 21,865,947;
- delta 349,952.

But the lens specification in `src/farmbench/runner/lifecycle-drivers-environmental.ts` has no 365-day horizon, and `machineTransform` changes only `machinery.machines[0]` to condition 95 vs 25. The two arms do not call `lay_up_machine`, do not run a winter, and do not post the 8,500-cent charge. The result is a synthetic proxy that is not marked `proxy: true`.

## What is broken for the profit audit

1. **Spring storage penalty is automatic.** On seed 1, day 1 is stored automatically even when status reports `freezing: false`. This adds an 85,000-cent fleet charge and blocks spring work unless the agent discovers the reversal tool. That is not a competitive lay-up choice; it is an unrequested season-start cost.
2. **The neglect case is automatically cured.** Because the Night pass stores idle machines on day 330, a neglectful agent receives the protection anyway. The only measured neglect penalty comes from the single night before the automatic pass.
3. **The damage is capped.** The six-night cap means a no-shed machine is only punished for a handful of freezing nights, regardless of how many freezing nights occur in the rest of the year.
4. **The published counterfactual does not exercise the tool or season.** It cannot support the benchmark's claim that the lens rewards a real lay-up policy over a real winter.

## Stage verdict

**Storage is not cosmetic, but the fixed-seed year does not yet provide a clean reward/punish signal.** A carefully handled fleet is measurably better than an exposed fleet in the engine, and the cost is real. The automatic calendar-only storage, bounded cold-loss cap, and synthetic counterfactual prevent the audit from concluding that a full 365-day year rewards the operator's lay-up decision in the way the prompt requires.

## Recommended fixes

1. Make the automatic lay-up temperature-aware or disable it; then compare a tool-driven `lay_up_machine` arm against a no-action arm over the same full seed and horizon.
2. Remove or recalibrate the six-night cold-exposure cap so the full winter exposure is represented.
3. Replace the one-day `machineTransform` lens with a scripted counterfactual that invokes `lay_up_machine` on the full fleet before the freeze, has a control arm that does not, and writes a matching ledger/NAV result over the real horizon.
4. Run at least one fixed seed to day 365 through the public dispatcher and record the terminal NAV difference as the authoritative profit check. Until that is done, the economic verdict should remain conditional.


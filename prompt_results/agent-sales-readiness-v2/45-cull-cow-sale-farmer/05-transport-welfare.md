# Stage 5 - Transport welfare

Question: `transportWelfare` - does a poor welfare result change the sale outcome or only decorate it?

Docs read: `lat.md/livestock-systems.md` (Welfare and husbandry; Movement, processing, and reportables), `lat.md/community-welfare.md#Animal care`, `lat.md/livestock.md` (Dairy and processing).

## Live caller chain (source-verified)

`src/farmbench/engine/livestock-welfare.ts#transportWelfare` (line 328)
-> `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` (2904)
-> `src/farmbench/tools/registry/animal-care.ts` `cull_livestock` (1047)
-> `src/farmbench/tools/livestock/registry-livestock-depth.ts` auction path (365)
-> `src/farmbench/engine/livestock-processing.ts#processorTransportSettlement` (1127)

The model: `transportScore = base(condition) - max(0, hours-4)*2.5`; shrink `= (100-score)*0.12 + max(0,hours-8)*0.4`; mortality only below score 60; `payoutMultiplier = conditionMultiplier * (1-shrink/100) * max(0.75, 1-mortality*10)`; `violation` at score < 30 or poor and > 8 h.

## What works (runtime-probed, seed 1)

`sellLivestock` on `H-001`, one head, varying only transport args:

| condition/hours | transportScore | netRevenueCents | mortalityHead | violation |
|---|---|---|---|---|
| careful / 0 h | 100 | 124 | 0 | false |
| careful / 4 h | 100 | 124 | 0 | false |
| standard / 4 h | 75 | 118 | 0 | false |
| poor / 4 h | 40 | 100 | 1 | false |
| standard / 24 h | 25 | 96 | 1 | true |

So the result is not decorative on this outlet: it changes net cash by up to 29%, removes extra head at poor scores, and records a welfare violation at score < 30 (`recordWelfareViolation`, `livestock-welfare.ts`, 294).

## What is broken or missing for an AI agent

1. **The inputs are caller-chosen and uncosted.** `transportCondition` and `transportHours` are plain arguments (`registry-livestock.ts`, 2876-2908). Nothing derives hours from distance or a haul booking, nothing charges for "careful", and nothing persists the declared condition. An agent can always pass `careful/0h` and get a free +5.2% over `standard/4h` (124 vs 118) on every sale. A real welfare model would make the good choice costly or the bad choice gated; here it is a free price dial.
2. **No welfare floor on the live cull outlet.** The processor path enforces one (`processorTransportSettlement` sets `payoutMultiplier: 0` and `DELIVERY_WELFARE_BELOW_FLOOR` when either the herd or journey score is below `DELIVERY_WELFARE_FLOOR`), but `sellLivestock` and the auction path settle at any score with a discount.
3. **`cull_livestock` ignores transport entirely.** Probe P1 passed `transportCondition: 'careful', transportHours: 0` and got `ignoredArgs: ['transportCondition','transportHours']`, `transportCondition: 'standard'`, `transportHours: 4`, `transportScore: 75`. The payout is always `base x 0.97`, and because score is always 75 the `violation` branch is unreachable on this outlet - `recordWelfareViolation` can never fire there.
4. **No persisted transport record.** The herd's movement row records `head` and a note, not condition/hours/score/mortality, so the welfare consequence cannot be audited later or surfaced as a buyer-visible finding beyond the transient tool result.

## How to fix

- Derive transport hours from persisted logistics (destination distance, `haulDistanceKm`-style helper) and persist `{condition, hours, transportScore, shrinkPct, mortalityHead}` on the sale movement.
- Price "careful" (extra labour/hours) or gate "poor" behind an explicit risk acceptance, and apply the published `DELIVERY_WELFARE_FLOOR` rejection to `sellLivestock` and the auction path, as the processor path already does.
- In `cull_livestock`, either honour the transport args or remove them from the tool's advertised schema; do not accept-and-ignore them while describing transport welfare.

## Evidence

- source-verified: `livestock-welfare.ts#transportWelfare`/`recordWelfareViolation`; `registry-livestock.ts#sellLivestock`; `animal-care.ts` `cull_livestock`; `registry-livestock-depth.ts` auction; `livestock-processing.ts#processorTransportSettlement`.
- runtime-probed (P1, seed 1): the matrix above; `cull_livestock` with transport args -> `ignoredArgs: ['transportCondition','transportHours']`, fixed `standard/4h/75`.

# Null knobs fail closed

**Docs:** `lat.md/validity.md#Publication gates`, `lat.md/design-decisions.md#Gameability resistance`. **Source:** `validity/gates.ts:275-313`, `validity/gates.ts#evaluateValidityGates:190`. Evidence `S`.

## Intended behaviour

All-null fairness knobs must not satisfy V1.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Set every knob null | V1 requires five non-null knobs plus an independently recomputed seed-set commitment (`gates.ts:275-313`) `S` | guarded |
| Gate set evaluation | `evaluateValidityGates` evaluates V1–V9 as a set (`:190`) `S` | guarded |

## Verdict

**HELD.** No open finding on this path.

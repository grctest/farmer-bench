# Stage 5 - Transport welfare

`transportWelfare`: does a poor welfare result change the sale outcome or only
decorate it?

## What works

- `transportWelfare` (`src/farmbench/engine/livestock-welfare.ts:331-390`)
  derives `transportScore`, `shrinkPct`, `mortalityHead`, `welfareDelta`,
  `violation` and `issues` from condition, hours, head and herd welfare.
- In `sellLivestock` the result is live:
  - `payoutMultiplier` scales net revenue (`registry-livestock.ts:2895-2910`),
  - mortality removes animals and writes them off (`:2912-2980`),
  - a violation records a welfare violation and a disposal care task
    (`:2915-2920`, `:2972-2985`),
  - transport condition/hours are caller-chosen with validation
    (`:2868-2890`).
- The receipt reports `transportScore`, `transportShrinkPct`,
  `transportMortalityHead`, `welfareDelta` and `welfareViolation`
  (`registry-livestock.ts:3020-3035`).

## What is broken or missing

- **`cull_livestock` hard-codes standard transport for 4 hours and ignores
  caller transport args** (`src/farmbench/tools/registry/animal-care.ts:1010-1035`),
  so the same welfare engine is not controllable on that outlet.
- **Transport is a price discount, not a freight cost**: `careful` pays 1.02x
  while transport expense is never charged (`livestock-welfare.ts:370-384`;
  no freight posting in `sellLivestock`).
- **The `issues` list is not returned** in the sale receipt (only the numeric
  fields), so the agent cannot see "journey exceeds welfare limit".
- **A critical transport result does not block the sale**: `violation` is
  recorded but the sale proceeds if the multiplier stays ≥ 0.75
  (`livestock-welfare.ts:378-384`; no refusal in `sellLivestock`).

## How to fix

1. Let `cull_livestock` accept transport condition/hours or share the `sell`
   implementation.
2. Post freight as a real cost or document the multiplier as net-price.
3. Return `transportIssues`.
4. Refuse (or require an explicit override for) a journey above the published
   welfare limit.

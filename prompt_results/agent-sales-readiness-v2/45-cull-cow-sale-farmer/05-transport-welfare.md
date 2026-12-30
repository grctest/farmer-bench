# 05 — Transport welfare

**Question.** `transportWelfare`: does a poor welfare result change the sale outcome or only decorate it?

**Answer.** It changes the outcome on `manage_livestock action:sell`. On `cull_livestock` the caller cannot influence it — transport is hardcoded to `standard`/4 h and the args are echoed as ignored.

## What works

- `src/farmbench/engine/livestock-welfare.ts#transportWelfare` computes `transportScore`, `shrinkPct`, `mortalityPct`, `payoutMultiplier`, `violation` and `issues` from `condition` (`careful` / `standard` / `poor`), `hours`, `head` and `welfareScore`.
- `sellLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts`) reaches it with caller-controlled `transport`/`transportCondition` and `transportHours`/`hours`, rejects invalid conditions, and applies:
  - `netRevenueCents = round((revenue − commission) × transport.payoutMultiplier)` — a real money effect;
  - `mortalityHead = min(transport.mortalityHead, herd.head − head)` — removes extra head as `death` (transport mortality);
  - `recordWelfareViolation(state, herd.id)` when `transport.violation` — a persisted penalty.
- Seed-1 probe on two identical dairy-cow herds (5 head, condition 3):
  - `transportCondition: 'careful', transportHours: 4` → `netRevenueCents: 371691`
  - `transportCondition: 'poor', transportHours: 12` → `netRevenueCents: 262735`, `transportScore: 20`, `transportShrinkPct: 11`, `welfareViolation: true`
  That is a 29% reduction in net cash — transport welfare is not cosmetic.
- Invalid values (`transportCondition: 'bogus'`) return `VALIDATION_ERROR` with `allowed: ['careful','standard','poor']` before any state change (source-verified).

## What is broken or missing

- **`cull_livestock` ignores the caller's transport (`F-02`).** `src/farmbench/tools/registry/animal-care.ts` (tool `cull_livestock`) calls `transportWelfare({ condition: 'standard', hours: 4, head: headCount, welfareScore: herdWelfare(...).score })`, never reads `transport`/`transportCondition`/`transportHours` and reports them in `ignoredArgs`.
  - Seed-1 probe: `cull_livestock { herdId: 'H-L1', headCount: 10, transportCondition: 'poor', transportHours: 30 }` → `ignoredArgs: ['priceCentsPerHead','transportCondition','transportHours']`, `transportCondition: 'standard'`, `transportHours: 4`, `transportScore: 75`.
  - Consequence: the transport-welfare machine is unreachable on that outlet, and an agent cannot be penalised for a poor journey there.
- **`cull_livestock` reports `transportMortalityHead` but never removes it.** It computes `transport.mortalityHead` and returns it in `data`, but only calls `removeHead(state, herdId, headCount, ...)` — with standard/4 h the value is 0 today, so the dead field is latent. If the hardcoded condition ever changed, the head would not leave the herd.
- `sellLivestock` does not expose whether `welfareDelta` changes the herd's `welfareScore`; it reports `welfareDelta` and, on violation, calls `recordWelfareViolation` (source-verified).

## Status

- Evidence class: `source-verified` + `runtime-probed (seed 1)`
- Outcome: **works on `manage_livestock action:sell`; missing on `cull_livestock`**.

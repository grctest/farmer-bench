# Stage 2 — Shared input

Stage verdict: **Fully functional by source**.

## Scope

Cattle+crop: `manage_forage`/hay lot into `manage_livestock feed`; bees+crop: `manage_bees place` into the live crop pollination factor.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Cattle+crop: `manage_forage`/hay lot into `manage_livestock feed`; bees+crop: `manage_bees place` into the live crop pollination factor. | source-verified |
| Reachable | `manage_forage` (registry-work-order-forage.ts:35), `manage_livestock` (livestock.ts:85), `manage_bees` (apiary.ts:45). | source-verified |
| Executed | Registered once each; ration components validated against `SPECIES_RATIONS`; pollination actions are catalog-gated. | source-verified |
| Effective | Forage work-order completion mints hay/silage lots; feed draws inventory via `evaluateRation`; `manageBeesPlace` persists hives read by `effectiveHives`. | source-verified |
| Observable/recoverable | Feed components, pollination need and hive sites are observable. | source-verified |
| Settled/durable | Feed and hive costs post once; no parallel feed economy is created. | source-verified |
| Repeatable/economical | Complete a forage order, feed the resulting hay to cattle, or place hives before bloom; assert the receiving domain's persisted input. / Feed a forbidden component or place hives without a stand plan where required; assert a specific rejection and no phantom benefit. | source-verified |

## Complete trace

- **Public tool / action and schema:** Cattle+crop: `manage_forage`/hay lot into `manage_livestock feed`; bees+crop: `manage_bees place` into the live crop pollination factor.
- **Registration and availability predicate:** `manage_forage` (registry-work-order-forage.ts:35), `manage_livestock` (livestock.ts:85), `manage_bees` (apiary.ts:45).
- **Handler:** Registered once each; ration components validated against `SPECIES_RATIONS`; pollination actions are catalog-gated.
- **Engine mutation:** Forage work-order completion mints hay/silage lots; feed draws inventory via `evaluateRation`; `manageBeesPlace` persists hives read by `effectiveHives`.
- **Scheduler / Night caller:** Forage work orders complete through the scheduler night path; hive placement persists across ticks.
- **Persisted state and invariants:** Lot identity and hive seams pass invariants; `assertApiaryContracts` bounds contracts.
- **Observation / alert:** Feed components, pollination need and hive sites are observable.
- **Ledger / NAV / settlement:** Feed and hive costs post once; no parallel feed economy is created.

Exact source symbols: src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion; src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries; src/farmbench/engine/livestock-ration.ts#evaluateRation; src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace.

## Positive path

Complete a forage order, feed the resulting hay to cattle, or place hives before bloom; assert the receiving domain's persisted input.

## Negative / guard path

Feed a forbidden component or place hives without a stand plan where required; assert a specific rejection and no phantom benefit.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).

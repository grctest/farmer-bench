# Step 3 — Link specificity: whole-file links vs narrow symbol links

This step checks that prose naming a function, class, constant, or method links to `src/path/to/file.ts#symbol` rather than to the whole file.

## Inventory of source links in non-test docs

```text
TOTAL source links:        2397
WHOLE-FILE source links:     94 targets / 103 occurrences
SYMBOL source links:       2083 targets / 2294 occurrences
```

So ~95.7% of source links are already symbol-specific. The 103 whole-file occurrences were reviewed individually. Most are legitimate module-level references:

- Barrels and generated API files (`index.ts`, `public-engine.ts`, `ops-surface.ts`, `api-manifest.json`, all `public/*.ts` barrels) — prose names the barrel, not a symbol.
- State-seam and invariant module families (`state-seams.md`, `invariants.md`) — prose names a *set* of shapes or validators.
- Module groupings where the sentence says "handlers live in" (`tool-plumbing.md:29,35,41,47`; `crop-operations.md:45`; `finance.md:17`).

A smaller set names concrete symbols in backticks while linking only the file. Those are the specificity gaps.

## Strictly verifiable same-line gap

The script below found exactly one case where a whole-file link's target file actually exports a symbol that is named in backticks **on the same line**:

```text
lat.md/invariants.md:17  [[src/farmbench/engine/state/invariants-extra.ts]]
  bare-symbols-in-same-file=['assertDelegationState', 'assertFarmPlanState',
  'assertImageryState', 'assertIncidentState', 'assertLandEnterpriseState',
  'assertOwnerWorkState', 'assertSecurityState', 'assertValueAddedState']
```

Concrete proposed rewrite (text only — not applied):

- `` `assertOwnerWorkState` `` → `[[src/farmbench/engine/state/invariants-extra.ts#assertOwnerWorkState]]`
- `` `assertDelegationState` `` → `[[src/farmbench/engine/state/invariants-extra.ts#assertDelegationState]]`
- `` `assertOperationsLogState` `` → `[[src/farmbench/engine/state/invariants-extra.ts#assertOperationsLogState]]`
- `` `assertIncidentState` `` → `[[src/farmbench/engine/state/invariants-extra.ts#assertIncidentState]]`
- `` `assertValueAddedState` `` → `[[src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState]]`
- `` `assertSecurityState` `` → `[[src/farmbench/engine/state/invariants-extra.ts#assertSecurityState]]`
- `` `assertFarmPlanState` `` → `[[src/farmbench/engine/state/invariants-extra.ts#assertFarmPlanState]]`
- `` `assertImageryState` `` → `[[src/farmbench/engine/state/invariants-extra.ts#assertImageryState]]`
- `` `assertLandEnterpriseState` `` → `[[src/farmbench/engine/state/invariants-extra.ts#assertLandEnterpriseState]]`

The module-level `[[src/farmbench/engine/state/invariants-extra.ts]]` may remain as the section's introduction.

## Additional same-sentence conversions (verified across lines)

These lines pair a whole-file link (or a nearby module link) with a concrete symbol in backticks; the symbol definition was opened in source:

| Doc line | Bare code span | Verified definition | Proposed narrow link |
|---|---|---|---|
| `lat.md/land-water.md:55` | `failedInfrastructureKinds` | `infrastructure-assets.ts:312` | `[[src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds]]` |
| `lat.md/land-water.md:55` | `FAILED_BARN_CAPACITY_LOSS_HEAD` | `infrastructure-assets.ts:298` | `[[src/farmbench/engine/infrastructure-assets.ts#FAILED_BARN_CAPACITY_LOSS_HEAD]]` |
| `lat.md/land-water.md:55` | `failedStorageSpoilageFactor` | `infrastructure-assets.ts:304` | `[[src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor]]` |
| `lat.md/environmental-systems.md:29` | `HEAT_STRESS_TEMP_C` | `safety-system.ts:33` | `[[src/farmbench/engine/safety-system.ts#HEAT_STRESS_TEMP_C]]` |
| `lat.md/environmental-systems.md:29` | `ERGONOMIC_HOURS_THRESHOLD` | `safety-system.ts:20` | `[[src/farmbench/engine/safety-system.ts#ERGONOMIC_HOURS_THRESHOLD]]` |
| `lat.md/community-welfare.md:53` | `resolveOwnerExposure` | `owner-exposure.ts:149` | `[[src/farmbench/engine/owner-exposure.ts#resolveOwnerExposure]]` |
| `lat.md/community-welfare.md:53` | `OWNER_CAPABILITY_TOOLS` | `owner-exposure.ts:137` | `[[src/farmbench/engine/owner-exposure.ts#OWNER_CAPABILITY_TOOLS]]` |
| `lat.md/machinery-labor.md:11` | `fullConditionValueCents` | `machinery.ts:234` | `[[src/farmbench/engine/machinery.ts#fullConditionValueCents]]` |
| `lat.md/scheduler.md:55` | `FOREMAN_TASK_ALLOWLIST` | `delegation.ts:281` | `[[src/farmbench/engine/delegation.ts#FOREMAN_TASK_ALLOWLIST]]` |
| `lat.md/scheduler.md:61` | `useAutomationAsset` | `automation-assets.ts:281` | `[[src/farmbench/engine/automation-assets.ts#useAutomationAsset]]` |
| `lat.md/livestock-systems.md:79` | `drenchEfficacy` | `livestock-husbandry.ts:616` | `[[src/farmbench/engine/livestock-husbandry.ts#drenchEfficacy]]` |
| `lat.md/livestock-systems.md:79` | `vaccineEfficacy` | `herd-work.ts:363` | `[[src/farmbench/engine/herd-work.ts#vaccineEfficacy]]` |
| `lat.md/agent-readiness.md:95` | `runLifecycleDriver` | `lifecycle-drivers.ts:743` | `[[src/farmbench/runner/lifecycle-drivers.ts#runLifecycleDriver]]` |

Two further whole-file links on `lat.md/agent-readiness.md:95,97` can be narrowed because the sentence attributes behavior to a specific entry array:

- `[[src/farmbench/tools/registry/markets.ts]]` → `[[src/farmbench/tools/registry/markets.ts#marketsToolEntries]]` (`markets.ts:174` owns the `redirect: ['sell_spot','settle_elevator']` at `:578`).
- `[[src/farmbench/tools/registry/inputs.ts]]` → `[[src/farmbench/tools/registry/inputs.ts#inputsToolEntries]]` (`inputs.ts:26`).

## Broader bare-symbol set

The 21-symbol table in [step-2-section-coverage.md](step-2-section-coverage.md) is the complete set of exported symbols named in prose with no symbol link anywhere in the docs. Applying the conversions above plus the remaining table entries would raise symbol-link coverage for named symbols from 0% to 100% for that set.

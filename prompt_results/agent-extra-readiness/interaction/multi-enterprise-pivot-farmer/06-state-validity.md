# Stage 6 — State validity

Persona step: confirm the post-pivot state still passes invariant checks with no partial fields.

## Source-verified

`src/farmbench/engine/state/invariants.ts#assertStateInvariants` (104–…) is the single fail-fast hub: `schemaVersion === 1`, `assertUniqueIds`, `assertNonNegative`, `assertFinance`, then livestock/apiary (`assertLivestock`, `assertApiaryContracts`, `assertPoultry`, `assertHerdWorkState`, `assertCareLedgers`), machinery (`assertMachineInstallSeam`, `assertShopState`), storage (`assertStorageAssignments`, `assertStructureReferences`), land, and many more.

Live callers: `facade.ts#createRun:185`, `facade.ts#restoreRun:245`, `facade.ts#endPhase:306-309` (validated Night close or `FARMBENCH_VALIDATE=always`), `tick.ts#runTick:102-104` (default on), plus persistence snapshot reads. After each tool mutation the dispatcher validates before commit (`lat.md/tools.md#Dispatcher sessions`). `assertDomainCapabilities` (`active-domains.ts#assertDomainCapabilities`) runs alongside on creation/restore/validated ticks.

## Runtime probe (seed 1)

Every successful pivot tool call returned `OK` and the session state remained committed; `get_observation` and `get_farm_plan_status` succeeded after the pivot. The failed `buy_land` returned `INSUFFICIENT_FUNDS` with unchanged state (`cashCents` stayed 5,675,000 after the other purchases), demonstrating rollback/no partial write. No explicit full `assertStateInvariants` invocation was run after the pivot; validity here is **source-verified** plus dispatcher-acceptance-probed, not a direct invariant-probe.

## What works / what is broken

- **Works**: invariants are comprehensive and are attached to the same commit path as tool mutations; no partial field was observed.
- **Broken / missing**: `endPhase` validates only on Night close or when `validateAlways` is set. A pivot performed mid-day is not re-validated by the tick until Night. With `assertDomainCapabilities` also gated by `validate`, a misconfigured capability seam can persist for the rest of the day.
- **Fix**: pass `validateAlways: true` in `createRun({seed:'1', validateAlways:true})` for pivot probes, or in `endPhase` always run `assertDomainCapabilities` (cheap, domain-count sized) even when full `assertStateInvariants` is deferred to Night.

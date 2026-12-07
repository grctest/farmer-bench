# Stage 5: System-set construction

Trace `createStandardSystems` and `standardSystemNames`: is the tick system list
fixed regardless of how many domains are active?

**Verdict: Functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | No tool; engine assembly |
| Registration/availability | `createStandardSystems` called by the dispatcher (`runner/dispatcher.ts:434`) and facade (`engine/facade.ts:323`); `standardSystemNames` at `dispatcher.ts:435`, `facade.ts:332` |
| Handler | `createStandardSystems` (`engine/systems.ts:163-231`), `standardSystemNames` (`systems.ts:142-160`) |
| Engine mutation | None; builds the ordered `TickSystem[]` |
| Scheduler/Night caller | The assembled set is passed to `runTick` every phase |
| Persisted state/invariants | No state written by assembly; cached by catalog hash + assembly options digest (`facade.ts:319-328`) |
| Observation/alert | System names published via `observe.ts:3242` |
| Ledger/NAV | None |
| Source symbol | `src/farmbench/engine/systems.ts#createStandardSystems`, `#standardSystemNames` |
| Evidence class | source-verified |

## What works

- The assembly reads `StandardSystemOptions` (catalog-backed animals, apiary,
  events, crops, grain handling, equipment, shocks, competitors), never
  `activeDomains(state)`. Activating an enterprise changes state, not options,
  so the same names are produced before and after activation.
- `standardSystemNames` mirrors the exact conditionals of
  `createStandardSystems` (events/animals/apiary/supplyShocks/competitors), and
  `aquaculture` is unconditional in both.
- The facade cache key includes `assemblyOptionsDigest(defaultOptions)`, so a
  changed option set cannot silently reuse a stale system list.

## What is broken or missing

- None found for the invariance contract.

## Fix

None.

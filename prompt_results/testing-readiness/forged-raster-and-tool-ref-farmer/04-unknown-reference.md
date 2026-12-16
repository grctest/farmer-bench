# Path 4 - Unknown tool reference

Claim under test: `validateRegisteredToolReference` must catch `UNKNOWN_TOOL`
exactly once names are installed
(`lat.md/error-model.md#Validation boundaries`).

## Source evidence (source-verified)

- `src/farmbench/engine/enabling-tool-integrity.ts` keeps a module-level
  `installedToolNames`. `installRegisteredToolNames(tools)` (`:101`) sets it from
  `registeredToolNames(tools)`; `src/farmbench/tools/registry.ts:923` calls it
  once at module load with `providerVisibleTools()`.
- `validateRegisteredToolReference` (`:152`): before installation it parses and
  accepts the reference (deliberate, so bare state fixtures stay comparable);
  after installation it delegates to `validateToolReference(reference,
  installedToolNames)`, which returns `EMPTY_REFERENCE` or `UNKNOWN_TOOL` for a
  bad reference.
- `validateRegisteredToolReferenceStrict` (`:137`) calls
  `assertRegisteredToolsInstalled('strict tool validation')` and throws if the
  registry was never installed, so a strict caller cannot get the permissive
  pass-through.
- `noticeEnablingTool` (`src/farmbench/engine/observe-alerts.ts`) resolves legacy
  aliases then validates, so a hint never points at a phantom tool; the engine
  cannot import the registry, hence the push-in design.

## Observed state changes

None - pure validation.

## Rejection codes

`EMPTY_REFERENCE`, `UNKNOWN_TOOL` (and a thrown error in strict mode before
installation).

## Score effect

None; it protects hint quality.

## Verdict

PASS (source-verified). The pre-installation pass-through is a documented,
intentional window, and the strict variant closes it.

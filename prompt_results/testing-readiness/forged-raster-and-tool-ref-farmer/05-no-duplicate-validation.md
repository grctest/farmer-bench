# Path 5 - No duplicate validation

Claim under test: the check must not fire twice or accept the reference after a
reload (`lat.md/tool-domains#Registry groups`).

## Source evidence (source-verified)

- `validateRegisteredToolReference` has no side effects: it normalizes/parses and, once names are installed, compares against an immutable set. Calling it twice returns the same verdict.
- `installRegisteredToolNames` overwrites the single module-level set; a reload (module re-evaluation or a test calling it again with a different registry) replaces rather than appends, so there is no stale/duplicated name source.
- `noticeEnablingTool` resolves aliases (`resolveEnablingTool`) before validating, so `get_apiary_status` maps to `get_apiary_quality` and validates once, not twice.
- `enablingToolCoverageReport` (`src/farmbench/tools/registry.ts`) is a pure summary over a supplied hint list, so a repeated report cannot mutate registry state.

## Observed state changes

None.

## Rejection codes

Same single verdict per call: `EMPTY_REFERENCE`, `UNKNOWN_TOOL`, or `ok`.

## Score effect

None.

## Verdict

PASS (source-verified). The only "accept after reload" nuance is that a fresh process starts uninstalled until `registry.ts` is imported - by design for bare state fixtures.

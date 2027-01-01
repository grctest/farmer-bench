# Stage 03 — Forbidden rule fields

## Promise

`FORBIDDEN_RULE_FIELDS` rejects `rules`, `ruleset`, `scoring`, `scoringFormula`, `toolSemantics`, `errorCodes` and `mechanics` before unknown-field handling, so configuration cannot smuggle rule or scoring changes.

## Observed

`src/farmbench/runner/scenario-library.ts` defines `FORBIDDEN_RULE_FIELDS` with all seven documented keys and checks it first inside `assertScenarioLibrary` (before `SCENARIO_FIELDS`). Probe:

```
forbidden rejected: scenario x may not change rules or scoring (rules)
forbiddenScoring rejected: scenario x may not change rules or scoring (scoring)
```

The check fires before the unknown-field branch because the forbidden set is tested first and throws a distinct message.

`FORBIDDEN_RULE_FIELDS` is also module-private (not exported), same exposure issue as stage 02.

## Verdict

**Works.** The ordering and rejection semantics match the docs.

## Fix

Export the constant or adjust the doc symbol reference. No behavior change needed.

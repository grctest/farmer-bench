# Verification

Run: unattended source-only audit under `prompt_results/_rerun/RULES.md`.

## Verified from source

- Seeded, business-day turnaround and `availableAt` invariant
  (`engine/soil-test.ts:69-104`, `createSoilTestRecord`, `assertSoilTestRecord`).
- Availability gating at every in-repo credit/IDW consumer (`tools/registry/observe.ts:756`,
  `943-975`; `tools/registry/field-work.ts:1266`, `1440-1452`;
  `tools/registry-work-orders.ts:1266`, `1441-1452`; `tools/registry/observability.ts:549`,
  `1275`; `tools/registry/observability-variable-rate.ts:176`).
- Sampling-condition uncertainty doubles sampling error
  (`engine/soil-test.ts:SOIL_TEST_CONDITION_UNCERTAINTY_MULTIPLIER`,
  `measureComposite`, `applyNutrientError`).
- Condition inputs are state-derived and do not include scouting
  (`tools/registry/field-work-advisory.ts:291-359`).
- WFPS is bounded by fieldCapacity/saturation (< 0.6), below the 0.9 waterlogging
  threshold (`engine/soil.ts:159-166`, `250-260`).
- Night settlement applies the credit once after availability
  (`engine/soil-test.ts:527-575`; `engine/strip-trials.ts:326-334`).
- Caller-supplied sampling conditions are echoed as `ignoredArgs`
  (`tools/registry/field-work.ts:1340-1345`).

## Not verified

- **Runtime behavior: not re-probed.** No dispatcher probe or season was run (batch rules),
  and no model provider was invoked. The unreachable-waterlogging claim is derived from the
  invariant bounds and the texture constants, not from an executed run.
- No fixed-seed 365-day season was played; the advisory-only nature of the credit in the
  fertilizer decision is derived from the handler source, not observed.

## Environment

- No I/O (EIO) errors were encountered on the paths read.
- Commands used: file reads and source scans only.

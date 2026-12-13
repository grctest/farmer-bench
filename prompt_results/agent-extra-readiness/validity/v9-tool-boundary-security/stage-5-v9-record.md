# Stage 5 - V9 record

Question: is `capabilityEnforcementReport` built from measured inputs, or from a bare `declaredToolsOnly` boolean?

## What works

Measured inputs. `capabilityEnforcementReport` (`src/farmbench/validity/capabilities.ts:305-350`):

- runs `capabilityMatrix()` and derives `forbiddenCapabilities` from probes that were not denied;
- runs `secretExposureScan` over supplied payloads and secrets;
- runs `measureToolBoundary` only from `declaredTools`/`exposedTools` arrays and ignores the boolean input;
- sets `pass = declaredToolsOnly && forbiddenCapabilities.length === 0 && exposedSecrets.length === 0`;
- attaches advisory `authorityLiveness`, `architectureGateEvidence` and `errataGateEvidence`, which do not affect `pass`.

Both call sites that feed V9 pass the live arrays (`src/farmbench/validity/evidence.ts:452-455`, `src/farmbench/validity/production-verifiers.ts:82-92`). `--self-check`'s `capabilities` field is a summary derived from `evidence.v9`, not a stub source (`scripts/validity-gates.ts:371-385`).

## What is broken

Only the vacuous secret input (stage 4): the record is measured, but part of the measurement has no inputs in the release path.

## Fix

See stage 4.

Runtime: not re-probed.

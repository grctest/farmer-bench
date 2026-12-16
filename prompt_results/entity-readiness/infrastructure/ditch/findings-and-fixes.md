# Findings and fixes - ditch (ditch infrastructure asset)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| DI-STATUS-FIELD-PARITY | Low | Open | Observation asset rows carry fewer fields than get_infrastructure_status |

## DI-STATUS-FIELD-PARITY - Observation asset rows carry fewer fields than get_infrastructure_status

**Severity:** Low  
**Status:** Open

**Claim.** An agent that reads only `observation.infrastructure` sees less (for example no per-asset repair tool or full failure detail) than one calling `get_infrastructure_status`, so identical state is reported at two fidelities.

**Evidence.** Prompt note states this caveat for the entity; projection is `src/farmbench/engine/observe-views.ts#projectAssetWatch` versus `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`.

**Fix.** `src/farmbench/engine/observe-views.ts#projectAssetWatch`

**Regression scenarios.**

- Positive: Every field in the status tool is present in the observation row or explicitly marked tool-only, and both agree for the same state.
- Negative: A healthy asset with no paused orders produces an empty paused list in both.

Back to the [pack index](README.md).

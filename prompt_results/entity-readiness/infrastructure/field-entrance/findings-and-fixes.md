# Findings and fixes - field entrance (field_entrance infrastructure asset)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| FE-STATUS-FIELD-PARITY | Low | Open | Observation asset rows carry fewer fields than get_infrastructure_status |

## FE-STATUS-FIELD-PARITY - Observation asset rows carry fewer fields than get_infrastructure_status

**Severity:** Low  
**Status:** Open

**Claim.** The observation projection is less detailed than the status tool for the same persisted entrance.

**Evidence.** Prompt note caveat; `src/farmbench/engine/observe-views.ts#projectAssetWatch` versus `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`.

**Fix.** `src/farmbench/engine/observe-views.ts#projectAssetWatch`

**Regression scenarios.**

- Positive: The two readouts agree field by field.
- Negative: A healthy entrance with no paused orders shows an empty paused list in both.

Back to the [pack index](README.md).

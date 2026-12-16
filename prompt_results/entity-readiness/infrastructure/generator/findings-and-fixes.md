# Findings and fixes - generator (generator infrastructure asset)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| GN-STATUS-FIELD-PARITY | Low | Open | Observation asset rows carry fewer fields than get_infrastructure_status |

## GN-STATUS-FIELD-PARITY - Observation asset rows carry fewer fields than get_infrastructure_status

**Severity:** Low  
**Status:** Open

**Claim.** The observation projection is less detailed than the status tool for the same persisted generator.

**Evidence.** Prompt note caveat; `src/farmbench/engine/observe-views.ts#projectAssetWatch` versus `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`.

**Fix.** `src/farmbench/engine/observe-views.ts#projectAssetWatch`

**Regression scenarios.**

- Positive: The two readouts agree field by field, and fuel appears in `get_power_status` in both.
- Negative: A healthy generator with no outage shows the same reserve in both.

Back to the [pack index](README.md).

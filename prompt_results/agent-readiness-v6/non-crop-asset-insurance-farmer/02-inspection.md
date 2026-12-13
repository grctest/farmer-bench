# Stage 2 - Inspection

`underwriterInspection` and its state wrapper `inspectNonCropPolicy` are
implemented and publicly exported, but no tool, Night pass or handler calls
them. The inspection stage is not an implemented loop (INS-02).

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | none - no inspection tool in `insuranceToolEntries` | - | - | - | - | - | - | - | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` | source-verified |
| Helper | - | - | `underwriterInspection(upkeepDebtCents, recordsMissing)` | +0.1 uplift and `NEGLIGENT_MAINTENANCE` for upkeep debt; +0.2 and `RECORDS_INADEQUATE` for missing records; renewal refused when records missing | - | - | - | - | `src/farmbench/engine/non-crop-insurance.ts#underwriterInspection` | source-verified |
| State wrapper | - | - | `inspectNonCropPolicy(state, policy)` | Derives upkeep debt from machine condition and the policy asset; reads `noncrop_records_missing:<policy>:<year>`; returns a key `noncrop_inspection:<policy>:<year>` | - | The key is never persisted by any caller | - | - | `src/farmbench/engine/non-crop-insurance.ts#inspectNonCropPolicy`, `#nonCropInspectionKey` | source-verified |
| Callers | grep over `src` | - | - | Only `public/engine.ts` and `public/engine-production.ts` re-export it; no tool, Night pass or handler invokes it | - | - | - | - | `src/farmbench/public/engine.ts:870`; `src/farmbench/public/engine-production.ts:33` | source-verified |

## Walk decision

- `underwriterInspection` gates coverage on a real inspection with a specific
  enabling tool: **absent** - there is no inspection tool and no caller.
- Fully functional: **no** (INS-02).

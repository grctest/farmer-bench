# Verification log — argument/schema fuzz

All runtime results regenerated in this re-audit against the current tree with `bun -e` importing `createRun`, `createSession`, `invokeTool`.

| Input | Observed | Evidence |
|---|---|---|
| `get_observation{totally_unknown_key:1}` | `VALIDATION_ERROR`/`rejected`, "must NOT have additional properties" | runtime-probed |
| `get_observation{zones:['x']}` | `OK` (key schema `{}`) | runtime-probed |
| `get_observation{crop:Array(3000)}` | `OK` (key schema `{}`) | runtime-probed |
| `get_soil_report{fieldId:'NOPE'}` | `VALIDATION_ERROR`/`rejected`, reason only | runtime-probed |
| `manage_livestock{action:'get_herd',herdId:'NOPE'}` | `UNKNOWN_ID`/`rejected` | runtime-probed |
| `store_grain{binId:'B-001',...}` | `VALIDATION_ERROR`, "must NOT have additional properties" | runtime-probed |
| `isKnownToolCode('WINDOW_OVERLAP')` | `false` (cross-audit) | runtime-probed |
| `canonicalToolCode('UNKNOWN_ID')` | `NOT_FOUND` (helper unused at dispatch) | runtime-probed |
| `TOOL_REGISTRY.length` | 502 | runtime-probed |
| `toolArgSchema('crop'/'zones')` | `{}` | runtime-probed |

Provider-free; no workspace file outside the eight assigned folders modified.

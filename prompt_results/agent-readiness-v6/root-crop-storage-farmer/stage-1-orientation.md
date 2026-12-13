# Stage 1 - Orientation

Grounding root-crop windows, price units, rotation pressure and storage prerequisites. Evidence **source-verified**; runtime not re-probed.

Audit header: ruleset `realism_v1`, canonical standard opening, 365-day horizon, fixed seed 1 designated, no run executed.

## Evidence matrix

| Tool | Registration | Availability | Handler behaviour | Evidence | Verdict |
| --- | --- | --- | --- | --- | --- |
| `get_field_status` | `src/farmbench/tools/registry/observability.ts:500` (`observe`, `*`) | always advertised | Per-field stand, soil and history projection | `#observabilityToolEntries` | Functional read |
| `get_soil_status` | `observability.ts:2297` (`observe`, `*`) | always advertised | Soil pH/nutrients/water from persisted field soil | `#observabilityToolEntries` | Functional read |
| `get_crop_guide` | `src/farmbench/tools/registry/observability.ts#getCropGuide` (7.5, `*`) | always advertised | Catalog GDD targets/stages, alias map and per-crop prose; potato/sugar-beet guidance available when the catalog defines them | `#getCropGuide`; `lat.md/tool-domains.md` | Functional read |
| `get_weather_forecast` | `src/farmbench/tools/registry/observe.ts:496` (`observe`, `*`) | always advertised | Seeded forecast with published skill band for work windows and blight-favourable weather | `#observeToolEntries` | Functional read |
| `get_profit_levers` | `src/farmbench/tools/registry/profit-levers.ts:21` | always advertised | Read-only levers with prerequisite tools | `#profitLeversToolEntries` | Functional read |

## Notes

- Root price units are weight units (`cwt`, `t`, `short_ton`), converted by `src/farmbench/engine/storage-logistics.ts#rootQuantityCwt`; orientation tools do not convert or relabel them (source-verified).
- Storage prerequisites are discoverable from `store_root_crop` rejections: `NO_ROOT_QUALITY`, `INVALID_ROOT_UNIT`, `CAPACITY_EXCEEDED` with `enablingTool: build_root_storage` (source-verified).
- Rotation pressure is visible through field history in `get_field_status`; acceptance is enforced at planting (`src/farmbench/engine/field-history.ts#rotationAcceptance`).

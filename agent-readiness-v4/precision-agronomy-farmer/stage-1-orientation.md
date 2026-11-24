# Stage 1 — Orientation (v4)

**Works.** `get_field_status` publishes zone detail via `describeManagementZoneSeam` (`src/farmbench/tools/registry/observability.ts:149`), `get_zone_detail` reads `field.zones ?? field.managementZones` (`:323`), and `get_management_zones` now uses the same seam (`src/farmbench/tools/registry/advanced-systems.ts#managementZonesTool:1629`). Light probe: `get_management_zones` → `OK` with `source:'managementZones'`.

**Broken.** `get_climate` still returns `{regime:null, history:[], definition:null}` on seed 1 (probe), with no activation tool (PA-19). Imagery alerts now fire pre-expiry and name `order_imagery` (`src/farmbench/engine/imagery.ts:340-370`) and letter alerts name `manage_mail` (`src/farmbench/engine/letters.ts:385-405`), closing those PA-12 parts; `consultationAlerts` (`src/farmbench/engine/consultation.ts:348-368`) still emits bare text. The opportunity slice widened from 4 to 8 and a `soil_test` lever exists (`src/farmbench/engine/profit-opportunities.ts:96`), but information domains do not fully rotate (NEW-6 PARTIAL).

**Fix.** Report an explicit neutral climate case or add a gated `set_climate_regime`; add `enablingTool` to information alerts; rotate opportunities by active domain. See [findings-and-fixes.md](findings-and-fixes.md).

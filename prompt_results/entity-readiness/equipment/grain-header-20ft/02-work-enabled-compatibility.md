# Stage 2 — Capability and compatibility (mount, crop scope, header switch, speed/width)

**Verdict: Partially functional.** All catalog/configure gates are live; the **work-order activation** path binds a catalog header without requiring an owned, delivered fleet record (GH-03, High).

Persona/seed as in README. No runtime probe.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| `checkMachineConfigure` accepts combine + header; rejects a header on a non-combine | source-verified | `engine/machinery.ts#checkMachineConfigure` lines 943–954 (`headerMount === 'combine'` + `powerUnitKind !== 'combine'` → `IMPLEMENT_INCOMPATIBLE`) | pass |
| `headerCoversCrop` true for soybean/winter_wheat/oats/barley/canola/dry_bean, false for corn/corn_early/sorghum/sunflower | source-verified | `engine/machinery.ts#headerCoversCrop` (984–989); catalog `crop_scope` rows | pass |
| `HEADER_SWITCH_HOURS = 1` charged on header change | source-verified | `machinery.ts#HEADER_SWITCH_HOURS` (780), `#checkMachineConfigure` switchHours (959–961) | pass |
| 6.1 m width and 8 kph speed reach capacity math | source-verified | `tools/registry-work-orders.ts` headerRow resolution 649–689 → `planForZoneRequest` | pass |
| Header choice admitted by provider schema | source-verified | `tools/input-schema-fallbacks.json` `raw.all` includes `headerId`; generated schema admits it | pass |
| `configure_machine` refuses an unowned / undelivered / grounded / laid-up header | source-verified | `tools/registry/machinery-configure.ts#resolveFleetBinding` (46–141) | pass |
| `activate_work_order` requires an owned, delivered header before stamping it | source-verified | `tools/registry-work-order-activation.ts` headerArg block 1288–1418 resolves from **catalog only**; stamps `machine.headerId` at 1141–1151 | **FAIL — GH-03** |
| Wrong header not silently corrected at activation | source-verified | `machinery.ts#headerCoversCrop` check at `registry-work-order-activation.ts#1422` only checks catalog crop scope, not ownership | partial |

## Complete trace

- **Exposed:** `configure_machine` (order 47.5), `activate_work_order` (order 12), `start_work_order`/`harvest_field` (field-work 18–19). Generated schemas include `headerId`/`header_id`/`machineId`.
- **Reachable:** configure path uses `resolveFleetBinding` → `UNKNOWN_MACHINE` (enabling `buy_machine`), `MACHINE_NOT_DELIVERED`, `MACHINE_LAID_UP`, `MACHINE_OUT_OF_SERVICE`, `DUE_SERVICE`. Activation path resolves the attachment via fleet (1306–1317) but the header via catalog only (1388–1396).
- **Executed:** `checkMachineConfigure` (machinery.ts) computes switch hours/km; configure stamps `machine.headerId` and charges pending `switchHours` to the bound active order (registry/machinery-configure 348–386); activation stamps `machine.headerId` from `headerRec.id` (1141–1151) with no fleet check.
- **Effective:** crop-scope gate at configure (`registry/machinery-configure.ts#330`) and at activation (`registry-work-order-activation.ts#1422`); `headerMismatchAtOrder` and `headerCompatibilityForCrop` at harvest order creation (`registry-work-order-harvest.ts#419`, `#481`). Capacity uses header width/speed.
- **Observable:** `get_machine_status` publishes `headerId`, `configure`, `workingWidthM`/`workingSpeedKph` via catalog; `IMPLEMENT_INCOMPATIBLE` carries `enablingTool: 'configure_machine'` / `'buy_machine'`.
- **Settled / durable:** `assertStateInvariants` post-invoke; header id is stamped on the machine seam and survives ticks.
- **Repeatability:** mounting/unmounting charges switch hours each time by id comparison; no runtime probe.

Findings touching this stage: GH-03 (High), GH-SETTINGS (Medium, shared windows — see stage 4).

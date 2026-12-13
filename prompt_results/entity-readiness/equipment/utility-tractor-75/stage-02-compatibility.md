# Stage 2 - Work enabled and compatibility

Verdict: **Fully functional** (source-verified).

## Claim under test

The tractor carries `transport_machine` and powers every T1 75-hp implement;
`checkMachineConfigure` enforces the power ceiling; attach switching costs 0.5 h and header
switching 1 h with 8 kph switch travel; no implement silently binds to a tractor that cannot power
it; a compatible implement reaches a persisted crop or haul outcome.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Carries `transport_machine` | catalog row `capabilities: ["transport_machine"]`; operation listed in `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` (8-33) | source-verified |
| Power ceiling enforced | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (885-1000): `powerHp === null || powerHp < requiredPowerHp` -> `IMPLEMENT_INCOMPATIBLE` | source-verified |
| Enforced at configure | `src/farmbench/tools/registry/machinery-configure.ts` 225 | source-verified |
| Enforced at work-order activation | `src/farmbench/tools/registry-work-order-activation.ts` 1482-1512 (passes `boundEquip.power_hp` and `attachmentRec.required_power_hp`) | source-verified |
| Attach 0.5 h, header 1 h | `machinery.ts#ATTACH_SWITCH_HOURS` (814), `#HEADER_SWITCH_HOURS` (816), used in `checkMachineConfigure` 970-974 | source-verified |
| Switch travel uses catalog 30 kph | `machinery.ts#travelSpeedKphFor` (843-860) reads `working_speed_kph`; passed at activation 1497-1500; `switchKm = switchHours * speed` (975-984) | source-verified |
| Default switch travel 8 kph | `#SWITCH_TRAVEL_KMH` (819); fallback `#FALLBACK_TRAVEL_SPEED_KMH` (835) | source-verified |
| Implement capability must match operation | `checkMachineConfigure` 940-955 (`implementCapabilities.includes(operation)`) | source-verified |
| Header mount gate | 956-968: a combine header cannot be fitted to a tractor | source-verified |
| Compatible implement reaches a persisted outcome | work-order completion path in `src/farmbench/engine/crop-operations.ts` / `crop-completion.ts` keyed by order id; see the crop entity audits | source-verified (call path) |

## Trace

- Tools: `configure_machine` (`machinery-configure.ts`), work-order creation and activation
  (`registry-work-orders.ts`, `registry-work-order-activation.ts`).
- Handler -> engine: activation calls `checkMachineConfigure`, stamps `attachmentId`/`headerId`
  and charges `switchHours`/`switchKm` on the order.
- Persisted state: machine `configure.attachmentId`, `headerId`, `ballastKg`; order
  `chargedDistanceKm`/`chargedRoadKm` (`machinery-system.ts` 604-628).
- Observation: `get_machinery_status` shows configuration and repair state.
- Ledger/NAV: switch hours feed labour/fuel; no separate ledger line.

## Notes

A 75-hp unit refuses any implement whose `required_power_hp` exceeds 75; the refusal is specific
(`IMPLEMENT_INCOMPATIBLE` with both figures) and non-destructive. The tractor's own catalog
`required_power_hp` is null, as expected for a power unit.

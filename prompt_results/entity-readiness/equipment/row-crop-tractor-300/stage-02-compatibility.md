# Stage 2 - Work enabled and compatibility

Verdict: **Fully functional** (source-verified), with one Low note (RT3-08).

## Claim under test

The tractor carries `transport_machine` and powers T3 implements; `checkMachineConfigure`
enforces the T3 power ceiling; attach 0.5 h / header 1 h at 8 kph switch travel; no implement
silently binds to an under-powered tractor; a compatible implement drives a persisted outcome.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `transport_machine` | catalog capabilities; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | source-verified |
| Power ceiling | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (885-1000) | source-verified |
| At configure / activation | `src/farmbench/tools/registry/machinery-configure.ts` 225; `src/farmbench/tools/registry-work-order-activation.ts` 1482-1512 | source-verified |
| Attach 0.5 / header 1 | `#ATTACH_SWITCH_HOURS` (814), `#HEADER_SWITCH_HOURS` (816), 970-974 | source-verified |
| Switch travel | `#SWITCH_TRAVEL_KMH` (819), `#travelSpeedKphFor` (843-860) | source-verified |
| Capability/mount gates | 940-968 | source-verified |
| Persisted outcome | `src/farmbench/engine/crop-operations.ts`, `crop-completion.ts` keyed by order id | source-verified (call path) |

## Finding RT3-08 (Low)

The check enforces only a ceiling (`powerHp < requiredPowerHp`). A 300-hp tractor happily accepts a
75-hp implement with no warning about wasted capacity, which the brief asks to check. Fix: add a
bounded `OVERPOWERED_IMPLEMENT` advisory (not a refusal) when the tractor's power greatly exceeds
the implement requirement. Positive regression: a T1 implement on the 300-hp unit returns the
advisory. Negative regression: a matching implement returns none and still binds.

## Notes

An under-powered or mismatched implement is refused with `IMPLEMENT_INCOMPATIBLE` before switch
hours are charged.

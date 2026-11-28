# Stage 5: Waste duty gate — The flower-cull-compost farmer

**Stage verdict: dead-missing.** Waste duties charge real cash/standing but have no flower-cull duty kind, and one expiry helper has no production caller.

## Intent from the design docs
`lat.md/environmental-systems.md#Waste handling` describes waste duties and disposal standing effects.

## What the current source actually does
- **source-verified:** `src/farmbench/engine/waste-system.ts:63-89` defines `WasteDutyKind` / `WASTE_DUTY_KINDS` with no flower-cull member; `#chargeWasteDuty` has live callers at `src/farmbench/tools/registry/operations.ts:204,355`, and `#wasteStandingHit` is applied there.
- **source-verified:** `src/farmbench/engine/waste-system.ts#expiredProductApplied:268` has no production caller — only advisory/tests; `get_waste_status` requires a `collectionDay` in 1..365.
- **runtime-probed:** `get_waste_status {}` was rejected `VALIDATION_ERROR` (`collection day must be an integer from 1 to 365`), confirming the live validation path; no flower-cull kind is reachable.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe60.ts`
- Seed: `1`
- Observed ledger delta: cash 0; no flower-cull duty reachable
- Source symbols inspected: `src/farmbench/engine/waste-system.ts#WASTE_DUTY_KINDS`, `#chargeWasteDuty`, `#wasteStandingHit`, `#expiredProductApplied`, `src/farmbench/tools/registry/operations.ts:204,355`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

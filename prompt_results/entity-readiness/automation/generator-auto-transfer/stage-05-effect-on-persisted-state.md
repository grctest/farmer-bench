# Stage 5 — Effect on persisted state (`generator_auto_transfer`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| Effect: Effect is honestly notice-only (`AUTOMATION_GENERATOR_READY`). The real seam is `buyAutoma | automation-effects.ts#applyAutomationEffect generator branch (lines 539-549); power-system.ts#installGenerator / #generatorUsable / #advancePowerNight | source-verified | pass |
| Effect notes are bounded and idempotent | automation.ts#applyAssetEffect / automation-effects.ts | source-verified | pass |
| notice-only kinds are honest | automation-effects.ts camera/generator branches | source-verified | pass |

## Complete trace

- **Effect:** Effect is honestly notice-only (`AUTOMATION_GENERATOR_READY`). The real seam is `buyAutomationAsset` calling `installGenerator(20 kW, 200 L)` at purchase; `generatorUsable` requires a serviced switch; `advancePowerNight` burns `generatorNightFuelLitres` (0.05 L/kW-night, 1 L floor) and posts fuel cost on a carried outage. [source-verified]
- **Symbol:** automation-effects.ts#applyAutomationEffect generator branch (lines 539-549); power-system.ts#installGenerator / #generatorUsable / #advancePowerNight; note code `AUTOMATION_GENERATOR_READY`. [source-verified]
- **Persisted delta:** `extendedSystems.power` carries generatorKw, fuelL and autoTransfer; `powerAvailable` gates every other powered asset and `settlePowerExport` refuses a settlement while the grid is down. [source-verified]
- **Settlement:** any posted ledger entry derives cash from `accountBalanceCents`; no caller price or quantity enters the effect. [source-verified]
- **Notice-only honesty:** the camera/generator effect explicitly states it changes no state by itself; the real seam is elsewhere. [source-verified]

## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.

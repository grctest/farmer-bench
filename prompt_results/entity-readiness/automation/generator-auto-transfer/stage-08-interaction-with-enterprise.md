# Stage 8 — Interaction with the enterprise (`generator_auto_transfer`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| control Night is a strict no-op | automation.ts#runNightAutomations guards; automation-effects.ts early returns | source-verified | pass |
| downstream seam: `extendedSystems.power` carries generatorKw, fuelL and autoTransfer; ` | automation-effects.ts#applyAutomationEffect generator branch (lines 539-549); power-system.ts#installGenerator / #generatorUsable / #advancePowerNight | source-verified | pass |
| second field/farm control available | state-scoped effect predicates | source-verified | pass |

## Complete trace

- **Control:** A control Night with no asset, no power and no rule leaves fuel and cash unchanged. With the switch installed, a seeded `report_grid_outage` is carried: other serviced assets keep running while fuel burns, and a second field with no switch loses power. [source-verified]
- **Downstream read:** `extendedSystems.power` carries generatorKw, fuelL and autoTransfer; `powerAvailable` gates every other powered asset and `settlePowerExport` refuses a settlement while the grid is down. [source-verified]
- **Scoping:** linked assets act only on the linked herd/field; a second herd/field with no release/asset is the control and keeps its state. [source-verified]
- **Failure transparency:** a failed or unpowered asset records a specific execution reason and notice rather than silently claiming service. [source-verified]

## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.

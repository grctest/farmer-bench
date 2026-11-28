# Stage 12 — Profit, invariants and repeatability (`generator_auto_transfer`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| annual posted cost = capital 2,800,000c + maintenance 160,000c + labour 0.1h*365*1800c | source-derived arithmetic | source-verified | pass |
| effect benefit is source-derived but not runtime-probed | automation-effects.ts#applyAutomationEffect generator branch (lines 539-549); power-system.ts#installGenerator / #generatorUsable / #advancePowerNight | source-verified | not re-probed |
| second season persistence | state fields + chargeAutomationAnnualMaintenance | source-verified | pass |
| assertStateInvariants at end of runTick | tick.ts#runTick (line 103) | source-verified | pass |

## Complete trace

- **Cost side (source-derived):** 2,800,000c capital + 160,000c annual maintenance + 0.1h/day x 365 x 1,800c/h = 65,700c still-required hands = 3,025,700c first-year posted cost. The saved 0h/day is capacity headroom, not cash (`overheadReserveHoursForState`). [source-verified]
- **Benefit side:** Effect is honestly notice-only (`AUTOMATION_GENERATOR_READY`). The real seam is `buyAutomationAsset` calling `installGenerator(20 kW, 200 L)` at purchase; `generatorUsable` requires a serviced switch; `advancePowerNight` burns `generatorNightFuelLitres` (0.05 L/kW-night, 1 L floor) and posts fuel cost on a carried outage. [source-verified]
- **Verdict:** technical support is source-verified; **economic viability is not verifiable** from a source-only audit. No 365-day fixed-seed dispatcher run was authorized, and generic reference profitability does not establish this entity's profitability. [source-verified]
- **Second season:** condition, `lastMaintenanceYearIndex` and rule `assetId` are persisted; a second season would carry them, but it was not re-run. [source-verified]
- **Invariants:** `assertStateInvariants` runs every tick; no source-level counter-example was found for this entity. [source-verified]

## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.

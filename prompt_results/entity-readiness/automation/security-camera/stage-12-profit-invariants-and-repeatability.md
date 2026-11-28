# Stage 12 — Profit, invariants and repeatability (`security_camera`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| annual posted cost = capital 400,000c + maintenance 30,000c + labour 0h*365*1800c | source-derived arithmetic | source-verified | pass |
| effect benefit is source-derived but not runtime-probed | automation-effects.ts#applyAutomationEffect camera branch (lines 528-538); farm-security.ts#theftDeterrenceFactor (lines 425-456); finance/transfers-night.ts (line 173) | source-verified | not re-probed |
| second season persistence | state fields + chargeAutomationAnnualMaintenance | source-verified | pass |
| assertStateInvariants at end of runTick | tick.ts#runTick (line 103) | source-verified | pass |

## Complete trace

- **Cost side (source-derived):** 400,000c capital + 30,000c annual maintenance + 0h/day x 365 x 1,800c/h = 0c still-required hands = 430,000c first-year posted cost. The saved 0.1h/day is capacity headroom, not cash (`overheadReserveHoursForState`). [source-verified]
- **Benefit side:** Night effect is honestly notice-only (`AUTOMATION_SECURITY_MONITORED`). The real value is `installedSecurityCameras` (conditionPct > 0 && powerAvailable) → `theftDeterrenceFactor` starting at `CAMERA_LOSS_SHARE = 0.25`, multiplied by active controls and a fresh patrol (0.9) and clamped to [0.05, 1]; `finance/transfers-night.ts` applies it to realized theft loss. [source-verified]
- **Verdict:** technical support is source-verified; **economic viability is not verifiable** from a source-only audit. No 365-day fixed-seed dispatcher run was authorized, and generic reference profitability does not establish this entity's profitability. [source-verified]
- **Second season:** condition, `lastMaintenanceYearIndex` and rule `assetId` are persisted; a second season would carry them, but it was not re-run. [source-verified]
- **Invariants:** `assertStateInvariants` runs every tick; no source-level counter-example was found for this entity. [source-verified]

## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.

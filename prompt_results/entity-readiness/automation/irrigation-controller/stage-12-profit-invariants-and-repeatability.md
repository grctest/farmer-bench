# Stage 12 — Profit, invariants and repeatability (`irrigation_controller`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| annual posted cost = capital 1,200,000c + maintenance 90,000c + labour 0.25h*365*1800c | source-derived arithmetic | source-verified | pass |
| effect benefit is source-derived but not runtime-probed | automation-effects.ts#autoIrrigationTuning (lines 325-373) and automation.ts#runNightAutomations (lines 397-521) | source-verified | not re-probed |
| second season persistence | state fields + chargeAutomationAnnualMaintenance | source-verified | pass |
| assertStateInvariants at end of runTick | tick.ts#runTick (line 103) | source-verified | pass |

## Complete trace

- **Cost side (source-derived):** 1,200,000c capital + 90,000c annual maintenance + 0.25h/day x 365 x 1,800c/h = 164,250c still-required hands = 1,454,250c first-year posted cost. The saved 0.5h/day is capacity headroom, not cash (`overheadReserveHoursForState`). [source-verified]
- **Benefit side:** TWO DISTINCT PATHS: `autoIrrigationTuning` adds AUTO_IRRIGATION_UNIFORMITY_GAIN = 2 points/night to tracked pivots (AUTOMATION_NO_PIVOT when none); the separate `irrigation_timer` rule emits a proposed `irrigate_run` work order at `triggerPct ?? 40` and `amount ?? 6` mm, which needs `activate_work_order`. [source-verified]
- **Verdict:** technical support is source-verified; **economic viability is not verifiable** from a source-only audit. No 365-day fixed-seed dispatcher run was authorized, and generic reference profitability does not establish this entity's profitability. [source-verified]
- **Second season:** condition, `lastMaintenanceYearIndex` and rule `assetId` are persisted; a second season would carry them, but it was not re-run. [source-verified]
- **Invariants:** `assertStateInvariants` runs every tick; no source-level counter-example was found for this entity. [source-verified]

## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.

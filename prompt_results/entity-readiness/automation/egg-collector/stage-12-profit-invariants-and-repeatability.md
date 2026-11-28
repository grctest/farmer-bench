# Stage 12 — Profit, invariants and repeatability (`egg_collector`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| annual posted cost = capital 3,200,000c + maintenance 200,000c + labour 0.5h*365*1800c | source-derived arithmetic | source-verified | pass |
| effect benefit is source-derived but not runtime-probed | automation-effects.ts#autoEggCollection (lines 137-206) | source-verified | not re-probed |
| second season persistence | state fields + chargeAutomationAnnualMaintenance | source-verified | pass |
| assertStateInvariants at end of runTick | tick.ts#runTick (line 103) | source-verified | pass |

## Complete trace

- **Cost side (source-derived):** 3,200,000c capital + 200,000c annual maintenance + 0.5h/day x 365 x 1,800c/h = 328,500c still-required hands = 3,728,500c first-year posted cost. The saved 1.25h/day is capacity headroom, not cash (`overheadReserveHoursForState`). [source-verified]
- **Benefit side:** autoEggCollection takes `min(floor(productUnits), floor(head * AUTO_EGG_DOZENS_PER_HEAD * 12))` eggs per layer herd into a dated `AUTO-EGG-<year>-<day>` grade-A lot; the take is bounded by tick-accrued units so it cannot mint eggs above the lay rate. [source-verified]
- **Verdict:** technical support is source-verified; **economic viability is not verifiable** from a source-only audit. No 365-day fixed-seed dispatcher run was authorized, and generic reference profitability does not establish this entity's profitability. [source-verified]
- **Second season:** condition, `lastMaintenanceYearIndex` and rule `assetId` are persisted; a second season would carry them, but it was not re-run. [source-verified]
- **Invariants:** `assertStateInvariants` runs every tick; no source-level counter-example was found for this entity. [source-verified]

## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.

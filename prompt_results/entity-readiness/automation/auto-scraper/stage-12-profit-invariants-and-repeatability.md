# Stage 12 — Profit, invariants and repeatability (`auto_scraper`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| annual posted cost = capital 4,000,000c + maintenance 240,000c + labour 0.25h*365*1800c | source-derived arithmetic | source-verified | pass |
| effect benefit is source-derived but not runtime-probed | automation-effects.ts#autoScraping (lines 250-277) | source-verified | not re-probed |
| second season persistence | state fields + chargeAutomationAnnualMaintenance | source-verified | pass |
| assertStateInvariants at end of runTick | tick.ts#runTick (line 103) | source-verified | pass |

## Complete trace

- **Cost side (source-derived):** 4,000,000c capital + 240,000c annual maintenance + 0.25h/day x 365 x 1,800c/h = 164,250c still-required hands = 4,404,250c first-year posted cost. The saved 1h/day is capacity headroom, not cash (`overheadReserveHoursForState`). [source-verified]
- **Benefit side:** autoScraping multiplies each targeted herd's persisted `manureKg` by 0.6 (`Math.max(0, manure * 0.6)`). [source-verified]
- **Verdict:** technical support is source-verified; **economic viability is not verifiable** from a source-only audit. No 365-day fixed-seed dispatcher run was authorized, and generic reference profitability does not establish this entity's profitability. [source-verified]
- **Second season:** condition, `lastMaintenanceYearIndex` and rule `assetId` are persisted; a second season would carry them, but it was not re-run. [source-verified]
- **Invariants:** `assertStateInvariants` runs every tick; no source-level counter-example was found for this entity. [source-verified]

## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.

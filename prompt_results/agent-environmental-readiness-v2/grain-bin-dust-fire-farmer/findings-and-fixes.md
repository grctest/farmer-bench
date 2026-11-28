# Findings and fixes — grain-bin dust-fire farmer (re-run)

Severity-ranked, source-first. Every mechanic was re-read from current source; nothing was trusted from the prior folder. Evidence: **[source-verified]**, **[runtime-probed]**, **[committed-artifact]**.

## Medium — no spontaneous Night dust-fire event [source-verified]

`bin-entry.ts#recordBinEntry:270-358` applies the 10% value / 2% bushel / `smoke_damaged` consequence only when a `bin_entry` is performed. A source-wide search finds `binDustFireRisk` only in bin entry, status and observation; hot humid grain alone raises scores and sale-grade risk but never burns at Night. An agent that simply avoids entering a hot bin is never charged for the hazard.
**Fix:** add a Night dust-fire draw for lots with `risk > 60` using a dedicated seeded stream and bounded loss share (mirror `forage.ts#advanceForageNight`), wired from `labor-system.ts#advanceAllLaborNight`.

## Medium — mycotoxin onset doc/calibration mismatch [source-verified] [runtime-probed]

`drying.ts:683` documents that 20% moisture at 20 °C reaches the ≥50 sample-grade threshold within a 24–48 h window. Probe: `mycotoxinRiskIndex(20,20,24)=28.8`, `(20,20,36)=43.2`, `(20,20,42)=50.4`, `(20,20,48)=57.6`. Short hot spells spoil bushels without docking grade.
**Fix:** correct the comment, or retune `MYCOTOXIN_RISK_COEFFICIENT` (`drying.ts:687`) with a matching golden/reference review.

## Low — status view and settled entry can use different temperatures [source-verified]

`binSafetyStatus` (`bin-entry.ts:220-266`) takes grain temperature/RH from caller arguments, while `performBinEntry:182-189` prefers persisted `lot.grainTemperatureC`/`lot.grainHumidityPct`. Displayed risk can differ from settled risk.
**Fix:** share one persisted-lot air resolver between the two functions.

## Low — caller-controlled crusting flag [source-verified]

`resolveBinEntrySafety:91` reads `crustedGrain` from the caller. Oxygen, harness and observer are correctly state-derived with `ignoredArgs`, but crusting is a self-declaration.
**Fix:** derive crusting from persisted wet-holding/storage state, or require a work-order confirmation.

## Non-findings (verified working)

Risk score (`bin-entry.ts#binDustFireRisk`), hard entry gate with forged-argument rejection (`drying.ts#binEntryAllowed`, `bin-entry.ts#resolveBinEntrySafety`), recorded denials (`#performBinEntry`), real loss/settlement (`#recordBinEntry`), wet-bin spoilage and sample grading (`drying.ts#wetBinSpoilageBu`, `#effectiveGradeForLot` with live sale callers), and single discount authority (`grade-discounts.ts#GRADE_DISCOUNTS`) are all live. **[source-verified]**

## Previously reported, now resolved

- **Smoke damage grade can be overwritten — RESOLVED.** `crop-quality.ts#grainGradeAfterDrying:1837-1842` returns non-`high_moisture` grades unchanged; `aerateGrainLot` (`drying.ts:1294-1331`) preserves the grade, and `effectiveGradeForLot:815-818` reads `lot.grade` at sale. The ledger loss and the `smoke_damaged` mark now persist together. **[source-verified]**

**Current finding count: 4** (2 Medium, 2 Low).

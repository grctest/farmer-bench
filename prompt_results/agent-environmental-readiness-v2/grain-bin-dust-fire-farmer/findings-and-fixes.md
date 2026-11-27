# Findings and fixes — grain-bin dust-fire farmer

Severity-ranked, source-first. The prior audit folder's claims were not trusted; every mechanic below was re-read from current source.

## Medium — no spontaneous Night dust-fire event

`engine/bin-entry.ts#recordBinEntry:308-357` applies the 10% value / 2% bushel / `smoke_damaged` consequence only when a `bin_entry` is performed. Hot humid grain alone raises scores and sale-grade risk but never burns at Night. An agent that simply avoids entering a hot bin is never charged for the hazard.
**Fix:** add a Night dust-fire draw for lots with `binDustFireRisk > 60` using a dedicated seeded stream and a bounded loss share (mirror `engine/forage.ts#advanceForageNight:480-539`), wired from `engine/labor-system.ts#advanceAllLaborNight`.

## Medium — mycotoxin onset doc/calibration mismatch

`drying.ts:681-686` documents that 20% moisture at 20 °C reaches the ≥50 sample-grade threshold within a 24–48 h window; runtime probe gives `mycotoxinRiskIndex(20,20,24)=28.8`, crossing 50 only near 42 h. Short hot spells spoil bushels without docking grade.
**Fix:** correct the comment, or retune `MYCOTOXIN_RISK_COEFFICIENT` (`drying.ts:687`) with matching reference/golden review.

## Low — status view and settled entry can use different temperatures

`binSafetyStatus` (`bin-entry.ts:220-266`) takes grain temperature/RH from caller arguments, while `performBinEntry:182-189` prefers persisted `lot.grainTemperatureC`/`lot.grainHumidityPct`. The displayed risk can differ from the settled risk.
**Fix:** share one persisted-lot air resolver between the two functions.

## Low — caller-controlled crusting flag

`resolveBinEntrySafety:91` reads `crustedGrain` from the caller. Oxygen/harness/observer are correctly state-derived with `ignoredArgs`, but crusting is a self-declaration.
**Fix:** derive crusting from persisted wet-holding/storage state, or require a work-order confirmation.

## Low — smoke damage grade can be overwritten

`recordBinEntry:338` sets `grade:'smoke_damaged'` with no provenance flag; later drying/regrading paths can replace the grade while the ledger loss remains.
**Fix:** stamp `smokeDamaged:true` on lot `storageQuality` and make grade recomputation preserve it.

## Non-findings (verified working)

Risk score (`bin-entry.ts#binDustFireRisk`, R-verified), hard entry gate with forged-argument rejection (`drying.ts#binEntryAllowed`, `bin-entry.ts#resolveBinEntrySafety`, R-verified), recorded denials (`#performBinEntry`), real loss/settlement (`#recordBinEntry`), wet-bin spoilage and sample grading (`drying.ts#wetBinSpoilageBu`, `#effectiveGradeForLot` with live sale callers), and single discount authority (`grade-discounts.ts#GRADE_DISCOUNTS`) are all live. The published counterfactual uses the exact `smoke_damaged` grade this engine emits.

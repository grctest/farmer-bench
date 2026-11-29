# Findings and fixes — grain-bin dust-fire farmer (current-source re-run)

Severity-ranked, source-first. Every mechanic was re-read from current source; nothing trusted from the prior folder. Evidence: **[source-verified]**, **[runtime-probed]** (fresh probe this pass), **[committed-artifact]**.

## Medium — no spontaneous Night dust-fire event [source-verified]

`bin-entry.ts#recordBinEntry` (`:270-358`) applies the 10% value / 2% bushel / `smoke_damaged` consequence only when a `bin_entry` is performed. A source-wide search finds `binDustFireRisk` only in bin entry, alerts and observation (`observe-alerts.ts:2280`, `observe-views.ts:1338`); no Night loop draws a dust-fire event. Hot humid grain alone raises scores and sale-grade risk but never burns at Night, so an agent that avoids entering a hot bin is never charged for the hazard.
**Fix:** add a seeded Night dust-fire draw for lots with `risk > 60` using a dedicated stream and bounded loss share (mirror `forage.ts#advanceForageNight`), wired from the `labor-system.ts` Night passes.

## Medium — mycotoxin onset doc/calibration mismatch [source-verified] [runtime-probed]

`drying.ts:683` documents that a 20% moisture lot at 20 °C reaches the ≥50 sample-grade threshold within a 24–48 h window. Fresh probe: `mycotoxinRiskIndex(20,20,24)=28.8`, `(20,20,36)=43.2`, `(20,20,42)=50.4`, `(20,20,48)=57.6` with `MYCOTOXIN_RISK_COEFFICIENT = 0.02` (`:687`). Short hot spells spoil bushels without docking grade, contrary to the comment.
**Fix:** correct the comment to the ~42 h crossing, or retune the coefficient with a matching golden/reference review.

## Low — status view and settled entry can use different temperatures [source-verified]

`binSafetyStatus` (`bin-entry.ts:220-266`) takes grain temperature/RH from caller arguments (`:222`, `:244`, `:252`), while `performBinEntry` (`:182-189`) prefers persisted `lot.grainTemperatureC`/`lot.grainHumidityPct` (`:187`). Displayed risk can differ from settled risk.
**Fix:** share one persisted-lot air resolver between both functions.

## Low — caller-controlled crusting flag [source-verified]

`resolveBinEntrySafety:91` reads `crustedGrain` from the caller. Oxygen, harness and observer are correctly state-derived with `ignoredArgs`, but crusting is a self-declaration that can suppress a safety denial.
**Fix:** derive crusting from persisted wet-holding/storage state, or require a work-order confirmation.

## Non-findings (verified working)

Risk score (`#binDustFireRisk`), hard entry gate with forged-argument rejection (`drying.ts#binEntryAllowed`, `bin-entry.ts#resolveBinEntrySafety`), recorded denials (`#performBinEntry`), real loss/settlement (`#recordBinEntry`), wet-bin spoilage and sample grading (`drying.ts#wetBinSpoilageBu`, `#effectiveGradeForLot` with live sale callers), and single discount authority (`grade-discounts.ts:43`) are all live. **[source-verified]**

## Previously reported, now resolved (still resolved this pass)

- **Smoke damage grade can be overwritten — RESOLVED.** `crop-quality.ts#grainGradeAfterDrying:1837-1842` returns non-`high_moisture` grades unchanged; `aerateGrainLot` preserves the grade and `effectiveGradeForLot:803` reads `lot.grade` at sale. The ledger loss and the `smoke_damaged` mark persist together. **[source-verified]**

## Fix order

Night dust-fire event → mycotoxin calibration → temperature resolver → crusting flag.

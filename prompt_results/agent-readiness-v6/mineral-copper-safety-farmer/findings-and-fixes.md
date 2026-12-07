# Findings and fixes - mineral-and-copper-safety farmer

Ranked by severity. No source, test, catalog, config or lat.md file was modified.

---

## MN-01 - Medium - copper attribution outcome differs by detail tier

- **Severity:** Medium (partial mechanic / inconsistent outcome).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning` (`:758-878`), `#copperAttributionDisclosure` (`:722`); `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` (`:739-768`, `:1885-1915`); `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (`:316`, `:414`, `:582-600`).
- **Why:** the 100-head per-dose attribution cap is handled differently by detail tier. With individuals, only up to 100 animals are stamped, so overflow leaves clean animals and the sale gate reports `COHORT_MIXED_WITHDRAWAL`. With no individuals, a single group treatment record is appended, so the gate blocks the whole herd with `WITHDRAWAL_BLOCKED`. The same dose therefore yields a different sale outcome depending on detail. The `attributionCapped` field itself now exists on both the outcome and the gate result, so the earlier "gate has no attributionCapped field" claim is resolved.
- **Exact fix:** make the herd path mirror the individual cap semantics - either stamp a bounded subset ledger for herd detail, or have `saleGateForHerd` treat a capped group treatment as mixed scope (report `COHORT_MIXED_WITHDRAWAL` with `attributionCapped:true` and `attributionCapHead`) rather than blocking every head. Surface `attributionCapped`/`affectedHead` in the gate rejection data.
- **Positive regression:** a 150-head sheep flock dosed above the cap reports the same gate code and `attributionCapped:true` under both detail tiers.
- **Negative regression:** a 50-head flock under the cap reports `WITHDRAWAL_ACTIVE` (all dosed) under both tiers and no false `COHORT_MIXED_WITHDRAWAL`.

---

## MN-02 - Low - `assess_mineral_status` mutates herd state

- **Severity:** Low (hidden write in a read-named action).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock-followups.ts#deficienciesFollowup` (`:822-864`); alias at `:1535`.
- **Why:** the action is named/assessed as a status read but writes `herd.minerals.deficiencyFlags` back into state. The values are state-derived, so it is not exploitable, but an agent expecting a pure read mutates persisted state.
- **Exact fix:** either return the derived flags without persisting (observation-only), or rename/document the action as a state-refresh.
- **Positive regression:** calling the action twice leaves identical state after the first refresh.
- **Negative regression:** a caller-supplied `deficiencyFlags` still cannot change the persisted set.

---

## MN-03 - Low - note says `setMineralDeficiencies` validates a published set

- **Severity:** Low (documentation drift).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/livestock-nutrition.ts#setMineralDeficiencies` (`:241-250`).
- **Why:** the helper dedupes and slices to 16; it does not validate against a published set. Caller-forgery is prevented at the handler, which ignores caller flags and derives from state - not by this helper.
- **Exact fix:** correct the note wording, or add an explicit allowed-flag validation in the helper if that is the intent.
- **Positive regression:** an unknown flag passed to the helper is rejected (if validation is added).
- **Negative regression:** derived flags (`minerals low`, `low condition`, `poor health`) pass unchanged.

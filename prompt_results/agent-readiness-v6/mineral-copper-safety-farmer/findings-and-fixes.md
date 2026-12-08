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
- **Re-verified:** `livestock-nutrition.ts:758-882` (herd path appends a group treatment at `:786-814`; individual path stamps `markCount = min(sorted.length, 100)` at `:816-881`); `livestock-cohorts.ts:1885-1909` (`WITHDRAWAL_ACTIVE`/`COHORT_MIXED_WITHDRAWAL`) and `:1912-1920` (`WITHDRAWAL_BLOCKED`); `livestock-sale-gate.ts:316-318,414-415,582-600` (source-verified).
- **Improved fix:** if the gate starts consuming `attributionCapped`, it must also clear `herd.copperAttributionCapped` when the capped group treatment expires. The flag is only ever set (`livestock-nutrition.ts:802-804,872-874`) and never cleared, so it would otherwise report capped attribution forever, including after the withdrawal release. Regression: after the 28-day withdrawal elapses, the gate reports `OK` (or a fresh uncapped dose reports `WITHDRAWAL_ACTIVE`) with `attributionCapped:false`; a new above-cap dose sets it again.

---

## MN-02 - Low - `assess_mineral_status` mutates herd state

- **Severity:** Low (hidden write in a read-named action).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock-followups.ts#deficienciesFollowup` (`:822-864`); alias at `:1535`.
- **Why:** the action is named/assessed as a status read but writes `herd.minerals.deficiencyFlags` back into state. The values are state-derived, so it is not exploitable, but an agent expecting a pure read mutates persisted state.
- **Exact fix:** either return the derived flags without persisting (observation-only), or rename/document the action as a state-refresh.
- **Positive regression:** calling the action twice leaves identical state after the first refresh.
- **Negative regression:** a caller-supplied `deficiencyFlags` still cannot change the persisted set.
- **Re-verified:** `registry-livestock-followups.ts:822-864` writes `setMineralDeficiencies(herd, deriveMineralDeficiencies(herd))` into `state.livestock` and echoes caller flags as `ignoredArgs`; alias `assess_mineral_status` at `:1535` (source-verified).

---

## MN-03 - Low - note says `setMineralDeficiencies` validates a published set

- **Severity:** Low (documentation drift).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/livestock-nutrition.ts#setMineralDeficiencies` (`:241-250`).
- **Why:** the helper dedupes and slices to 16; it does not validate against a published set. Caller-forgery is prevented at the handler, which ignores caller flags and derives from state - not by this helper.
- **Exact fix:** correct the note wording, or add an explicit allowed-flag validation in the helper if that is the intent.
- **Positive regression:** an unknown flag passed to the helper is rejected (if validation is added).
- **Negative regression:** derived flags (`minerals low`, `low condition`, `poor health`) pass unchanged.
- **Re-verified:** `livestock-nutrition.ts:241-250` dedupes with `new Set(flags)` and slices to 16; no allowed-set check exists. The "validates against a published set" wording is in the remediation note, not in the helper (source-verified).

## New findings (enhancement pass)

## NEW-01 - Low - Capped individual copper dose can kill more head than it marks

- **Severity:** Low (edge-case state inconsistency between `herd.head` and `herd.individuals`).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning` (`:816-881`); constants `COPPER_DOSING_PER_HEAD_CAP = 100` (`:111`) and `COPPER_POISONING_MORTALITY_SHARE = 0.2` (`:94`).
- **Why:** `deaths` is computed from the whole flock head (`:772`) and `herd.head` is reduced by it (`:798`, `:868`), but only `deadCount = Math.min(markCount, deaths)` individuals (max 100) are marked dead (`:829-842`). For a flock above 500 head at full severity, `deaths > 100`, so extra animals vanish from `head` while remaining active individuals; `deathsHead` reports `dead.size` (100), understating the booked loss. This is the same per-head attribution cap family as MN-01 but in the mortality bookkeeping.
- **Exact fix:** book all deaths in both representations - either mark `deadCount = deaths` individuals (independent of the withdrawal stamp cap) or cap `deaths` at `markCount` and report the unmarked remainder explicitly; return the same number in `deathsHead` that is subtracted from `head`.
- **Positive regression:** a 600-head flock at severity 1 reports `deathsHead` equal to the `herd.head` reduction and leaves `head + dead individuals` consistent.
- **Negative regression:** a 50-head flock at low severity keeps the current death count and no spurious dead stamps.

## Enhancement pass summary

- MN-01 - Confirmed (Medium); fix improved (clear the sticky `copperAttributionCapped` on expiry).
- MN-02 - Confirmed (Low).
- MN-03 - Confirmed (Low).
- NEW-01 - New (Low).
- Counts: confirmed 3, corrected 0, invalidated 0, new 1.

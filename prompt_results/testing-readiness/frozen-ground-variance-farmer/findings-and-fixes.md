# Findings and fixes: frozen-ground-variance farmer

Ranked by severity.

## FGV-1 (Medium, source-verified) — State-issued variance exemption has no writer

- **File/symbol:** `src/farmbench/engine/manure-application.ts#manureVarianceActive` (`183-193`); `manureVariances` type reads in `manure-application.ts:168-175` and `manure-storage.ts:54-55`.
- **Why:** `grep "manureVariances"` finds only readers. No tool or engine function ever appends an `emergency_dnr_variance` record, so `manureVarianceActive` is always false and the documented winter exemption can never be granted. Per the brief, a path with no writer is not an implemented loop.
- **Exact fix:** Add a regulator-driven writer (a compliance/agency action or event handler) that appends `{ kind: 'emergency_dnr_variance', issuedYearIndex }` to `extendedSystems.manureVariances`, validated by an invariant, and expose it through a compliance readout.
- **Positive regression:** With a stamped variance, a frozen-ground liquid-CFO spread is not `prohibited` and keeps full winter efficacy.
- **Negative regression:** A caller-supplied `emergency_dnr_variance: true` without the stamp is still ignored and the efficacy cut still applies.
- **Re-verified:** `src/farmbench/engine/manure-application.ts:183-193`; reads at `:168-175` and `src/farmbench/engine/manure-storage.ts:55,1036-1052`; repo-wide grep finds no writer (source-verified). The windrow path in `manure-storage.ts` is affected by the same missing writer.

## FGV-2 (Medium, source-verified) — Omitted incorporation hours bypass the timing cut

- **File/symbol:** `src/farmbench/engine/manure-application.ts#manureIncorporationTiming` (`728-739`); caller `manure.ts:592-604`.
- **Why:** For `surface_broadcast`, `const hours = input.hoursToIncorporation ?? 0` treats an unreported incorporation time as immediate, so a spread with no `hours_to_incorporation` keeps efficacy `1` even though surface manure left unincorporated should lose N. Only a caller who volunteers a value `> 96` is penalised.
- **Exact fix:** When `applicationMethod === 'surface_broadcast'` and `hoursToIncorporation` is undefined, apply the conservative default band (past four days, `0.7`) or persist an incorporation deadline and evaluate it at settlement; do not assume zero hours.
- **Positive regression:** A surface broadcast with no incorporation record is efficacy-cut.
- **Negative regression:** A surface broadcast incorporated within 96 hours keeps full efficacy.
- **Re-verified:** `src/farmbench/engine/manure-application.ts:731` (`hoursToIncorporation ?? 0`) and `:728-739` (source-verified). The inconsistency is internal: `calculateManureNutrients` uses the worst-case surface-broadcast volatilization fraction (0.4) when hours are omitted (`:493-499`, `:283-289`), while this timing gate treats the same omission as on-time.

## FGV-3 (Low, source-verified) — Caller snow/ground inputs are silently discarded

- **File/symbol:** `src/farmbench/tools/registry/manure.ts` (`310-320`, `373-389`, `466-487`).
- **Why:** `snow_cover_cm` and `ground_frozen` are validated, then the winter assessment recomputes them from weather/soil, shadowing the caller values. The tool description advertises them as optional inputs, and unlike other overridden args they are not echoed in `ignoredArgs`.
- **Exact fix:** Either honour the caller values when the field has no calibrated reading, or push them to `ignoredArgs` so the substitution is visible.
- **Positive regression:** Supplying `snow_cover_cm` either changes the assessment or is reported as ignored.
- **Negative regression:** Omitting them is unchanged.
- **Re-verified:** `src/farmbench/tools/registry/manure.ts:310-320` (caller snow validated), `:466-469` (weather/soil values shadow it), `:533-548` (the `ignoredArgs` loop omits snow/ground) (source-verified).

## FGV-4 (Low, source-verified) — One winter spread can record several violations

- **File/symbol:** `src/farmbench/tools/registry/manure.ts` (`489-526`, `583-604`).
- **Why:** A frozen-ground spread inside the winter window can record `manure_window` and `manure_frozen` (and `manure_runoff` for a breach) in one call, so the "recorded once" intent is per-kind rather than per-spread.
- **Exact fix:** Collapse to one violation per spread with a combined reason list, or explicitly document per-kind recording.
- **Positive regression:** One spread yields at most one violation row.
- **Negative regression:** Distinct spreads still record separately.
- **Re-verified:** `src/farmbench/tools/registry/manure.ts:489-526,583-604`; `recordViolation` appends unconditionally (`src/farmbench/engine/compliance.ts:906-939`) (source-verified). Per-kind recording may be intended (each row is a distinct breach cause), so the fix should prefer the "document per-kind recording" option over collapsing rows.

## New findings (enhancement pass)

## NEW-01 (Medium, source-verified) — Exactly 500 AU skips both the calibrated and provisional winter bans

- **File/symbol:** `src/farmbench/tools/registry/manure.ts` (`460-498`); `src/farmbench/engine/manure-application.ts#manureWinterSpreadAssessment` (`234-238`); contrast `src/farmbench/engine/manure-storage.ts` (`1049-1051`).
- **Why:** `useCalibratedWinter` is true when `animalUnitCapacity >= 500` (`manure.ts:460-462`), but the calibrated assessment is only `applicable` when animal units are strictly `> 500` (`manure-application.ts:234-238`). At exactly 500 AU the assessment returns `applicable: false, prohibited: false`, and the `else if (isWithinProvisionalWinterManureBan(...))` branch (`manure.ts:498-506`) is skipped, so a winter spread gets no efficacy cut and no `manure_window` violation. At 499 AU the provisional ban applies, and the windrow path (`manure-storage.ts:1049-1051`) correctly falls back to the provisional ban when the calibrated assessment is not applicable. Whether exactly 500.0 AU is reachable from herd state is source-possible but was not runtime-probed.
- **Exact fix:** Mirror `manure-storage.ts:1049-1051`: compute `winterProhibited = winterAssessment?.applicable ? winterAssessment.prohibited : isWithinProvisionalWinterManureBan(state.clock.day)` and apply the cut/record from that single value.
- **Positive regression:** At 500 AU in the winter window with snow-covered/frozen ground, the spread is efficacy-cut and records `manure_window`.
- **Negative regression:** At 501 AU the calibrated rule still governs (a stamped variance still lifts it), and at 499 AU behaviour is unchanged.

## Enhancement pass summary

- FGV-1 - Confirmed (Medium); scope extended to the windrow path.
- FGV-2 - Confirmed (Medium); strengthened by the opposite default in the nutrient calculation.
- FGV-3 - Confirmed (Low).
- FGV-4 - Confirmed (Low); prefer documenting per-kind recording over collapsing rows.
- NEW-01 - New (Medium): 500-AU boundary skips both winter bans.

Counts: confirmed 4, corrected 0, invalidated 0, new 1.

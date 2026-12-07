# Findings and fixes: frozen-ground-variance farmer

Ranked by severity.

## FGV-1 (Medium, source-verified) — State-issued variance exemption has no writer

- **File/symbol:** `src/farmbench/engine/manure-application.ts#manureVarianceActive` (`183-193`); `manureVariances` type reads in `manure-application.ts:168-175` and `manure-storage.ts:54-55`.
- **Why:** `grep "manureVariances"` finds only readers. No tool or engine function ever appends an `emergency_dnr_variance` record, so `manureVarianceActive` is always false and the documented winter exemption can never be granted. Per the brief, a path with no writer is not an implemented loop.
- **Exact fix:** Add a regulator-driven writer (a compliance/agency action or event handler) that appends `{ kind: 'emergency_dnr_variance', issuedYearIndex }` to `extendedSystems.manureVariances`, validated by an invariant, and expose it through a compliance readout.
- **Positive regression:** With a stamped variance, a frozen-ground liquid-CFO spread is not `prohibited` and keeps full winter efficacy.
- **Negative regression:** A caller-supplied `emergency_dnr_variance: true` without the stamp is still ignored and the efficacy cut still applies.

## FGV-2 (Medium, source-verified) — Omitted incorporation hours bypass the timing cut

- **File/symbol:** `src/farmbench/engine/manure-application.ts#manureIncorporationTiming` (`728-739`); caller `manure.ts:592-604`.
- **Why:** For `surface_broadcast`, `const hours = input.hoursToIncorporation ?? 0` treats an unreported incorporation time as immediate, so a spread with no `hours_to_incorporation` keeps efficacy `1` even though surface manure left unincorporated should lose N. Only a caller who volunteers a value `> 96` is penalised.
- **Exact fix:** When `applicationMethod === 'surface_broadcast'` and `hoursToIncorporation` is undefined, apply the conservative default band (past four days, `0.7`) or persist an incorporation deadline and evaluate it at settlement; do not assume zero hours.
- **Positive regression:** A surface broadcast with no incorporation record is efficacy-cut.
- **Negative regression:** A surface broadcast incorporated within 96 hours keeps full efficacy.

## FGV-3 (Low, source-verified) — Caller snow/ground inputs are silently discarded

- **File/symbol:** `src/farmbench/tools/registry/manure.ts` (`310-320`, `373-389`, `466-487`).
- **Why:** `snow_cover_cm` and `ground_frozen` are validated, then the winter assessment recomputes them from weather/soil, shadowing the caller values. The tool description advertises them as optional inputs, and unlike other overridden args they are not echoed in `ignoredArgs`.
- **Exact fix:** Either honour the caller values when the field has no calibrated reading, or push them to `ignoredArgs` so the substitution is visible.
- **Positive regression:** Supplying `snow_cover_cm` either changes the assessment or is reported as ignored.
- **Negative regression:** Omitting them is unchanged.

## FGV-4 (Low, source-verified) — One winter spread can record several violations

- **File/symbol:** `src/farmbench/tools/registry/manure.ts` (`489-526`, `583-604`).
- **Why:** A frozen-ground spread inside the winter window can record `manure_window` and `manure_frozen` (and `manure_runoff` for a breach) in one call, so the "recorded once" intent is per-kind rather than per-spread.
- **Exact fix:** Collapse to one violation per spread with a combined reason list, or explicitly document per-kind recording.
- **Positive regression:** One spread yields at most one violation row.
- **Negative regression:** Distinct spreads still record separately.

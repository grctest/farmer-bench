# 02 — Hidden pressure

**Intent.** `lat.md/precision-agronomy.md#Vertebrate pests:45-53` describes seeded, field-addressed per-species pressure that "never publish[es] hidden truth"; `wildlifePressure` draws from the dedicated `wildlife` stream with a peak-day seasonal band.

**Trace.** `src/farmbench/engine/wildlife.ts#wildlifePressure:158-184` reads `field.cropStand?.cropId ?? 'fallow'`, zeroes any species whose `crops` list excludes that crop, draws `uniform(seed,'wildlife',day,phase,index)`, and applies `0.25 + 0.75 * max(0, 1 - distance/spreadDays)` rounded to 2 decimals. `WILDLIFE_PROFILES` (deer, goose, crow, vole, rabbit) pins peak day, spread and vulnerable window.

**Live callers (grep over `src/`).** `wildlifePressure` has three refs: its definition, `wildlifeObservation:193` (to add noise), and `wildlifeFieldFactor:253` (damage math). No tool, observation builder, alert, or notice calls it directly.

**Observed (`probes/probe-main.ts`, seed 1, day 97, corn on F-001).** Hidden draw `{deer: 0.34, goose: 0.14, crow: 0.07, vole: 0.02, rabbit: 0}`; the bare-field variant (crop `fallow`) returned all zeros for every species, confirming crop gating. The same seed reproduced the same vector across two clean builds; seed 2 gave a different vector (`deer: 0.32, goose: 0.36, …`).

**Verdict.** Works as a private, seed-addressed draw. **Broken in consequence:** the draw never reaches a yield effect unless a control is installed — see [08-evidence-and-settlement.md](08-evidence-and-settlement.md) and finding F1. Also, on a field with no matching crop the draw is identically zero, which makes the all-zero shortcut in `wildlifeObservation` an exact disclosure of "no pressure" (finding F6).

**Fix.** Keep the draw and stream addressing as-is. Restore the damage path (F1) and stop treating an all-zero draw as a no-noise special case (F6).

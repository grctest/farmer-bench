# Stage 3 — Minerals (v4, seed 1)

**Works.** `set_mineral_deficiencies`, `order_input` (priced `mineral-mix`/`sheep-mineral` lot), and `supplement_minerals` still settle real inventory and clear flags; `mineralBalancingDose` clears the oldest flag at Night when cover suffices (`src/farmbench/engine/livestock-nutrition.ts:100-132,225-242`). The Night tick now also derives `deficiencySeverity(herd.minerals?.deficiencyFlags)` (`livestock-tick.ts:942-944`), so flags have at least one new downstream reader.

**Still-open (CN-05).** The flags are still caller-supplied labels: `src/farmbench/tools/livestock/registry-livestock-followups.ts#deficienciesFollowup` accepts any array of non-empty strings and writes it verbatim. No `assess_mineral_status` tool exists (repository symbol search), and `buildObservation`/`observe-alerts.ts` has no deficiency alert. A supplement can clear an invented label with no evidence requirement.

**Agent impact.** Correction mechanics are real; diagnosis and decision support are not. The new severity reader does not make the flags truth-derived. Source-verified, runtime not re-probed; no post-v3 fix landed.

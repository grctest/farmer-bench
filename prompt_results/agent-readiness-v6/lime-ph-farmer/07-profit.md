# Stage 7 — Profit

Persona action: measure corrected-pH sufficiency and yield against spend across the season and a second application cycle. A three-season staleness window may exceed the 365-day horizon; report that separately from technical support and do not infer profitability from seed 1 or the generic reference year.

Evidence basis: source-only; **no runtime probe**; `realism_v1`; canonical opening; 365-day horizon. Claims are **source-verified** arithmetic, not measured outcomes.

## Evidence matrix

| Question | Source-derived result | Class |
| --- | --- | --- |
| Can pH correction raise sufficiency/yield in this opening? | No. `scenario.ts#startingSoil` sets `ph: 6.5`; `soil.ts#PH_OPTIMAL_BAND = [6,7]`; `phQualityFactor(6.5) = 1`; `nutrientSufficiencyBand = min(nutrientQuality, 1)` → already `adequate` on the pH channel. Applying lime moves 6.5 → at most 6.8, still inside the band, so the factor stays 1. | source-verified |
| Is the mechanism live at all? | Yes. `agronomy.ts#createAgronomySystem` multiplies `phQualityFactor(cropNutrients.soil.ph)` into production quality every tick; `applyLimeWorkOrder` persists the pH change; `crop-completion-harvest.ts#applyHarvestCompletion` settles the resulting yield. | source-verified |
| What does entry cost? | `lime_capable_spreader` 2,400,000¢ + `lime_spreader_kit` 60,000¢ (must be bought/configured — absent from `equipment.json#starting_fleet`); lime 3,500¢/t; soil test 1,500¢/composite (2 composites standard, 16 grid on the 40-acre field); scheduler fuel/wear additional. | source-verified |
| Can a second application cycle run? | Yes technically: after full correction pH ≈ 6.8 < `LIME_PH_CEILING = 7`, so `createLimeWorkOrder` allows another order and only emits an "already in band" warning; inventory reservation prevents double-committing tons. Economically it is pure extra cost. | source-verified |
| Is the three-season staleness rule reachable in 365 days? | No. `LIME_STALE_SEASONS = 3` / `LIME_STALE_DAYS = 1095` exceed the horizon. No caller passes `staleAfterDays`, so `limeStaleStatus` always uses `LIME_STALE_DAYS_WITHIN_HORIZON = 274` and never sets `paybackBeyondHorizon`. The within-horizon 274-day staleness *is* reachable (lime applied early + no retest → 0.97 grading drag). | source-verified |
| Does seed 1 or the reference year prove persona profitability? | No. No dispatcher run was performed; no seed was probed. Committed reference artifacts (`docs/reference/...`) are dated evidence and are not persona-specific. | source-verified (non-probe) |
| Is there a fixed class ceiling? | Yes: `soilClassYieldMultiplier` (A+ 1.0 … C 0.72) multiplies yield potential at planting; it is separate from `phQualityFactor`, and `soilGradingQualityFactor` is invoked at harvest with `soilClass: undefined` because the ceiling was already applied upstream. Liming cannot lift a class B/C ceiling. | source-verified |

## Complete trace (stage 7)

- **Exposed / reachable / executed.** The full loop — `soil_test` → `recommend_lime` → `order_input` → `apply_lime` → scheduler completion → `get_nutrient_status`/`get_field_status` — is exposed and executable per stages 2–5. No hidden state or caller-forged value is required to *book* an application.
- **Effective.** `applyLime` mutates `field.soil.ph` and the production quality channel; a lime sale price cannot be caller-forged (the lime product price is catalog-derived); inventory and ledger postings are balanced and single-writer.
- **Observable / recoverable.** Warnings disclose "already in sufficiency band", staleness, expected pH delta, hopper loads and enabling tools; `harvest-summary` status exposes actual `revenueCents`/`costCents`/`netCents` for a true post-season comparison.
- **Settled / durable.** Cash, inventory, standing crop and harvested lots post once through the ledger and are read by `computeNav`; the horizon boundary (day 365 → yearIndex+1, day 1) is handled by absolute ordinals in `limeStaleStatus` and `HarvestSummaryRecord`.
- **Repeatable / economical.** A second application and a within-horizon staleness cycle are technically repeatable, but the persona's return is structurally negative at the canonical opening: it pays ≈2.7M+ cents for a pH change with `Δ phQualityFactor = 0` and, if it forgets a retest, a 3% staleness drag on top. Neither generic reference profitability nor seed 1 is claimed to transfer; no runtime evidence supports a profitable outcome.

## Verdict

- **Technical support: Partially functional** — the pH loop is live end to end, with partial VRA/test-precondition/incorporation gaps and an unreachable three-season branch.
- **Economic viability: Not viable at the canonical opening (source-derived impossibility).** `phQualityFactor(6.5) = 1` leaves no headroom for a pH-only edge; entry requires capital outlay with no sufficiency or yield gain. **Not verifiable by runtime** (no probe) for any other seed/strategy.

## Findings touching this stage

- LP-06 (High) — economic impossibility at canonical opening.
- LP-05 (Low) — three-season staleness/payback disclosure unreachable; 274-day staleness is reachable and does bite.
- LP-02 / LP-03 (Medium) — VRA lime plan and test-precondition gaps that shape a real agent's path.

**Stage verdict: Not verifiable / source-derived impossibility.**

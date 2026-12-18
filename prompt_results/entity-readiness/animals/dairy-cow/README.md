# Dairy cow (`dairy_cow`) - entity readiness audit

- Prompt: `prompts/plan-prompt/animals-07-dairy-cow.md`
- Evidence basis: source-first; no runtime probe, test suite or live model provider was run. Nothing here is **runtime-probed**.
- The shared instruction file `/tmp/opencode/plan-prompt-instructions.md` was absent in this environment; the assigned prompt file carries the full instructions and was followed directly.
- Persona for arithmetic only: seed `3` (the documented reference seed), ruleset `realism_v1`, canonical opening (`standard`), 365-day horizon, individual livestock detail. No fixed-seed run was executed, so no stage claims runtime success.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** substantial but with material inconsistencies. Identity/acquisition (200000¢/head, 6-40 head), the four-component TMR (yield *and* health penalties), the 40->680 kg / 730-day / 6.5 FCR growth curve, the Wood lactation shape (peak day 57), the 4 °C / 9 °C bulk-tank gates, persisted SCC/component pricing, the 14-day dairy HPAI milk hold and the shared livestock sale gate are live at source. Open inconsistencies: dry-off authorities (245 vs 305 vs 200), SCC limits (400k gate vs 750k calibrated reject), treatment withdrawal units (ticks vs days/hours), welfare not reading tank state, heat-intake lever inputs not threaded, a double warm-tank discount and a milk base price that is ~2.2x the calibrated Class III.
- **Economic viability:** not established. No 365-day run was executed, and the source arithmetic suggests milk revenue is over-stated relative to the calibrated Class III base.

## Stage index

| # | Document | Verdict |
|---|---|---|
| 1 | `stage-01-identity-acquisition.md` | pass (source) |
| 2 | `stage-02-housing-siting.md` | partial |
| 3 | `stage-03-ration-nutrition.md` | pass (source) |
| 4 | `stage-04-weather-thermal.md` | partial |
| 5 | `stage-05-health-biosecurity.md` | partial |
| 6 | `stage-06-breeding-lifecycle.md` | partial (dry-off authority split) |
| 7 | `stage-07-daily-chores.md` | partial |
| 8 | `stage-08-products-grading.md` | partial |
| 9 | `stage-09-sell-cull.md` | pass (source; calf hauling unproven) |
| 10 | `stage-10-manure.md` | partial |
| 11 | `stage-11-death-disposal.md` | partial |
| 12 | `stage-12-profit-invariants.md` | not verifiable |

## Finding index

See `findings-and-fixes.md`. D-F1/DC-01 and D-F2/DC-02 remain open at source; D-F3 onward are this pass's findings.

- D-F1 (High) dry-off authority split
- D-F2 (High) SCC limit split (400k gate vs 750k calibrated)
- D-F3 (High) milk base price vs Class III
- D-F4 (Medium) treatment withdrawal unit inconsistency
- D-F5 (Medium) welfare ignores tank/bedding
- D-F6 (Medium) heat-intake lever inputs not wired
- D-F7 (Medium) warm-tank discount applied twice
- D-F8 (Medium) no dairy calibrated lifecycle baseline
- D-F9 (Medium) catalog 25 units/day vs live Wood yield
- D-F10 (Low) Wood 305-day total below RHA band
- D-F11 (Low) dumped-milk ledger memo nets to zero
- D-F12 (Low) stale day-305 dry-off comment
- D-F13 (High) purchased dairy cattle carry no age or maturity

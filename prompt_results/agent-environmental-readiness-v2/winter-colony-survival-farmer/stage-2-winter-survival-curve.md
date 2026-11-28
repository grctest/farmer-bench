# Stage 2 — Winter survival curve (winter colony survival)

**Intent.** The calibrated loss curve should affect colony counts (`lat.md/livestock.md#Apiary`).

**Source-verified [S].** `CALIBRATED_APIARY.winterLossPct` (`calibrated-livestock.ts:296`) gives the band; `apiaryWinterSurvivors:326` returns the midpoint expectation. `bees.ts:1380` computes `expectedSurvivors` and `:1427` logs it in the loss notice. Actual removals use `winterLossFraction({feedDeficitKg, rationKg, miteLevel, queenStatus})` rolls per colony at `:1382-1407`.

**Runtime probe [R].** `apiaryWinterSurvivors(10)=7`, `(100)=70` (30 % loss midpoint) — the helper is calibrated and deterministic.

**Findings.**
- **Medium (F37-02) [S]** — the calibrated expectation is advisory only; it never governs which colonies are removed. **Fix:** make the expectation authoritative or rename the helper to `expectedApiaryWinterSurvivors`.

**Resolved:** calibrated winter-loss values are live and used in notices — confirmed this run.

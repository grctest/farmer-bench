# Stage 2 — Winter survival curve (winter-colony-survival)

**Intent.** Is the calibrated loss curve live and affecting colony counts?

**Source-verified.** `calibrated-livestock.ts# CALIBRATED_APIARY:296` band `winterLossPct {min:25,max:35}`; `#apiaryWinterSurvivors:326` returns `hives * (1 - 0.30)`; `#winterLossFraction:374` returns `base(0.30) + 0.2*feedShare + 0.25*miteShare + 0.15 if queenless`, clamped to 0.9. `bees.ts:1370-1431` runs once at day-365 night: per colony it computes `winterLossFraction({feedDeficitKg (snapshotted before settlement at :1268), rationKg, miteLevel, queenStatus})`, rolls `uniform(seed,'apiary',...,'winter_loss',...) >= loss`, and removes failures. `springSurvivors` is persisted (`:1413-1417`).

**Runtime probe:** `apiaryWinterSurvivors(10)=7`; `winterLossFraction` prepared `{0 mite, 0 deficit}` → 0.313; neglected `{deficit 15 kg, mite 0.6, queenless}` → 0.8.

**Finding (Medium).** `apiaryWinterSurvivors` itself is not the settlement authority — it appears only in the notice message (`bees.ts:1380,1427`). The calibrated band is nonetheless live as the *base* of `winterLossFraction`, so the curve is effectively applied; the helper name invites auditors to expect it to set counts directly. **Fix:** either have `winterLossFraction` call `apiaryWinterSurvivors` for the base or document the helper as advisory.

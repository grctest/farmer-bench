# Stage 1 — Orientation

**Question:** do `buildObservation` and the info reads surface specialists, fees, confidence scopes and the enabling request tool?

**Source-verified — mostly.** `src/farmbench/engine/consultation.ts#SPECIALISTS` (lines 30-79) publishes vet (25,000c / 2 days / 0.90 accuracy), agronomist (15,000 / 3 / 0.86), nutritionist (12,000 / 2 / 0.82), accountant (20,000 / 5 / 0.88), lawyer (30,000 / 6 / 0.84) and union_rep (5,000 / 1 / 0.80), each with a published bias and conflict flag. `SPECIALIST_TOPICS` (lines 153-162) publishes the single topic each specialist may advise on. `consultationAlerts` (`consultation.ts:1215-1290`) is joined into `buildObservation` via `observe-views.ts` and reports `costCents`, `briefQuality`, `conflictOfInterest`, `arrivalDay`, cap usage (`used`/`max`, `perSpecialist`/`maxPerSpecialist`) and `enablingTool` for each request.

**Gap:** the specialist catalog, fees and scopes are not published in `buildObservation` itself — an agent learns them by calling `manage_consultation` (status) or `get_observation` alerts after booking. The enabling `manage_consultation action=request` tool is registered (stage 2) but not advertised in the pre-book observation view.

**Verdict:** functional after the first call. **Fix (Low):** add a `specialists` catalog block with fees, lags, topics and `enablingTool: 'manage_consultation action=request'` to `buildObservation` so an agent can choose before spending.

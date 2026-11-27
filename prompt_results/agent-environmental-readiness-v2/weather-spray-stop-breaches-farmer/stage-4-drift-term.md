# Stage 4 — Drift term

**Verdict: Works.** Deposition physics and ticket precision both change complaint probability and efficacy.

**Design intent.** `lat.md/weather.md#Field weather` documents `driftDepositionFactor` and `driftSetbackDistanceM`; `lat.md/compliance-trade.md` documents drift terms.

**Source-verified trace (S).**
- `weather.ts#driftDepositionFactor` (`:1340`): pays nothing when the target is inside the scaled setback buffer or more than 60° off downwind; otherwise decays with distance and scales with wind up to 12 m/s. `weather.ts#driftSetbackDistanceM` widens a label buffer by `max(0, windMs−5)×6` m (`lat.md/weather.md:23`).
- `crop-operations.ts:685-703` computes `labelBufferM`, seeded field source position (`fieldLocationFromId`), a downwind target and `driftFactor`; the factor drives efficacy and complaint probability (`:712` onward).
- `spray-ticket-terms.ts#sprayTicketDriftMultiplier` (`:149-164`) applies `SPRAY_TICKET_COMPLETE_DRIFT_FACTOR` for complete+read-back tickets, `SPRAY_TICKET_SPECIFIED_DRIFT_FACTOR` for complete/specific, `VAGUE_HOURS_MULTIPLIER` for vague, else 1; `#applySprayTicketDriftTerm` (`:167-194`) multiplies a base probability and clamps to [0,1].
- `crop-interventions.ts:294` also consumes `driftDepositionFactor` for intervention outcomes.

**Runtime probe (R).** Not run for the geometric helper (requires a field-location fixture); constants and call sites source-verified.

**What works / gaps.** Real physical deposition and anti-mint ticket precision. Gap: field positions are hashed from the field id (`lat.md/weather.md:23`), so drift geometry is stable but not operator-controllable — correct for anti-forgery, but an agent cannot choose a more sheltered layout.

**Fix.** None required; document the deterministic geometry in `get_spray_stop_status` data so agents do not attempt to supply coordinates.

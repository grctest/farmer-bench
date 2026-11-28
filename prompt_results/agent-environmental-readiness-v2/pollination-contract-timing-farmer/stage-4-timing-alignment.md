# Stage 4 — Timing alignment (pollination-contract timing)

**Intent.** The agent must be able to tell whether rental window and actual crop flowering overlap (`lat.md/crops.md`).

**Source-verified [S].** `phenology.ts#stageForGdd:433` labels flowering at the calibrated GDD fraction; `registry-apiary-contracts.ts:108-137` uses projected flowering to build the window and exposes a basis string. At settlement `bees.ts:1467-1478` checks `stand.stage === 'flowering'` OR `stageForGdd(stand.gddAccrued, stand.gddTarget) === 'flowering'`, plus `bloomOverlapDays > 0`.

**Runtime probe [R].** `stageForGdd` is a live pure function consulted at settlement — a misaligned window (no flowering during the rental) yields zero delivered colonies and the booking-fee branch.

**Findings.**
- **Low (F38-04) [S]** — `get_apiary_quality` lacks `bloomOverlapDays`, so the agent cannot read the overlap measure that settlement uses. **Fix:** add to quality row.

**Resolved:** `stageForGdd` is consulted at settlement and flowering is genuinely required for full fee — the suspected "settle at full fee without flowering" gap no longer reproduces.

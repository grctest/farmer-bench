# Stage 5 — Pollination contracts (drought-heat at bloom)

**Intent.** Heat/drought-scaled pollination should reduce settlement on active contracts (`lat.md/livestock.md#Apiary`, `lat.md/events-markets.md#Events`).

**Source-verified chain [S].** `bees.ts#createApiarySystem:1455-1570` settles contracts at night on/after `endDay`: delivered colonies require live population/health, a sensitive crop, `stage === 'flowering'` or `stageForGdd(...) === 'flowering'`, and `bloomOverlapDays > 0`. Settlement applies `feeFactor = (1 - beekeeperFallout.feeDockShare) * forageScale * coverage`, where `forageScale = clamp(forageIndex(...droughtSeverity...), 0.4, 1)` (`bees.ts:1510-1530`). Misaligned rentals settle at `POLLINATION_BOOKING_FEE_SHARE=0.25` (`apiary-booking-fee.ts`).

**Runtime probe [R].** Drought severity 0.8 → forage 0.44 → `forageScale` 0.44, so a delivered bloom contract settles at ~44 % of full fee vs 1.0 under clean forage. Heat does not directly enter settlement; it reaches contracts indirectly via desiccated forage.

**Findings.**
- **Medium (F34-05) [S]** — the advisory `manage_bees action:forage` path (`registry-livestock-bees-actions.ts:1513`) omits drought severity, so the agent cannot pre-compute the settlement scale it will actually receive. **Fix:** shared `forageIndexForState` helper.
- **Medium (F34-06) [S]** — `get_apiary_quality` carries no `bloomOverlapDays`/drought basis needed to judge contract risk. **Fix:** add settlement-basis fields to the quality row.

**Resolved (verified):** bloom-overlap settlement with `stageForGdd`, full-fee gating and booking-fee fallback are live — previously flagged concerns no longer reproduce.

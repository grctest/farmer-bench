# Stage 2 — Offer generation (pollination-contract timing)

**Intent.** Offers should be generated from real crop flowering, not a generic season window (`lat.md/events-markets.md`, `lat.md/crops.md`).

**Source-verified [S].** `nextPollinationOffer` (`registry-apiary-contracts.ts:66-214`) builds `bloomWindows` from fields whose stand stage/GDD projects flowering (`:79-137`), labels them "crop in bloom" or "projected bloom from <stage>" (`:133-137`), and returns those offers first (`:184-199`). Only when no fields exist does it fall back to `rules.nectar_season_start_day`/`end_day` labeled "calendar bloom fallback" (`:144-155`, `:201-214`).

**Explicit gap check result:** the prompt's suspected gap ("offers follow a nectar-season window rather than crop flowering") **no longer reproduces** when fields exist — confirmed live this run.

**Findings.**
- **Medium (F38-03) [S]** — `offerId` embeds mutable start/end days (`registry-apiary-contracts.ts:186,204`), so a GDD-driven window revision changes the ID and yields `STALE_OFFER`/`POLLINATION_WINDOW_ELAPSED`. **Fix:** stable identity + mutable window payload.

**Resolved:** crop-bloom-timed offer generation is live.

# Gate 8 — Valued and refused correctly

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

Grade → cash chain:

1. `alfalfaForageQuality` → `{grade, qualityScore}` with US No.1 ≥0.85,
   US No.2 ≥0.7, else `sample` (`crop-quality.ts:598`).
2. Bale moisture band comes from the catalog handling profile (`forage.ts:81`);
   severe wet-baling gate `WET_BALING_SEVERE_MOISTURE_PCT` (default 22) (`forage.ts:157`).
3. `settledLotPriceCents` consumes persisted grade and lot value
   (`market-sale-paths.ts`).
4. Unsigned alfalfa takes the 0.8× fallback (`timing-curves.ts:1062`, `:1111`).
5. `premium_alfalfa` programme requires a conforming US No.1 lot with cleanout,
   off-type sample, moisture and grade certificates (`specialty-contracts.ts:993`).

**Not fully re-traced:** that every outlet (`processor`, `feed_mill`,
`coop_contract`) reads the same persisted grade and moisture. Marked an open
verification item. **Verdict: pass with one open parity item.**

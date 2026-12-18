# Gate 10 — Repeatable and economical

**Verdict: Partially functional; runtime repetition not re-probed (see caveat).** Static
guards make duplicate, replay and year-boundary paths terminate without throws; economic
viability is plausible only beyond the scored horizon and is distorted by the listed
gaps.

## Repeatability (source-derived, not runtime-probed)

- No harness throw paths found on canonical calls: `postLedgerEntry` rejects
  unbalanced/zero postings *before* mutation; `consumeInventoryQuantity` throws only
  when a caller names a missing/excess lot, which every guarded outlet prevents;
  `removeBlock` returns `UNKNOWN_STRUCTURE` rather than posting zero
  (`perennial-blocks.ts:1344-1350`).
- Duplicate care, harvest, sale, removal and replay all terminate with a rejection code
  and unchanged state (gate 7/9). `record_block_yield` returns unchanged state on a
  same-kind duplicate year (`perennial-blocks.ts:663-671`).
- Multi-year: block age and structure wear are clock-derived and persist; nightly wear
  runs on `day % 30 === 0` (`finance/structure-wear-night.ts:21`); the bearing gate
  opens at age 3. A 365-day run cannot monetise peach; 730 days (two crop years) still
  cannot bear a year-0 block; 1095 days gives one bearing year at year index 2.
- Seeds `1`, `2`, `3` were **not** executed. Determinism is source-verified only:
  `uniform(seed, 'agronomy.yield_noise', clock.day, phase, 0)` with
  `rngPhaseCoordinate(yearIndex,'night','perennial',field.id)` (`rng.ts:99-123`) is the
  sole seed-derived settlement input; no live provider was invoked.

## Support cost vs economic viability (separate results)

**Support cost (technical).** One establishment posting, one posting per successful
prune/thin, one lot at harvest, one sale or disposal posting, one removal posting;
owner hours 4/2/2/3/2 charged once on success with a 12 h/day cap (enforced only when
the `wellbeing` seam exists). No free action restores grade or capital.

**Economics (source-derived arithmetic, noise unprobed).**
- Establishment: 40 ac × 1,500,000¢ = 60,000,000¢ vs 10,000,000¢ opening cash →
  canonical opening is refused `INSUFFICIENT_FUNDS` (P1).
- Full-care bearing lot at the noise midpoint: factor 0.903 → 541,800 lb, US No. 1,
  27,090,000¢ book. Unpruned: 0.767 → US No. 2, 19,558,500¢. Unpruned + load 100:
  0.614 → `sample`, refused, 2,500¢ disposal. Two good bearing years plus removal
  salvage can exceed establishment cost, but only outside the scored horizon.
- The refused `sample` lot still inflates NAV by its book value (P2), so terminal NAV
  can overstate realised cash even when the sale is refused.

## Unresolved economic / mechanics gaps

- **P1 (High)** canonical block is unaffordable; **P5 (High)** the bearing harvest
  alert is mistimed; **P2/P3/P4 (High)** valuation, frost and disease seams are broken.
- **P18 (Medium)** repeated bearing harvests do not write down the structure basis;
  salvage is retained and no replant reserve is charged, so long-run orchard economics
  are not represented beyond the disclosed profile.
- **P14 (Medium)** `chillHours = 800` has no engine consumer, so a warm winter has no
  economic consequence.
- **P9/P10 (Medium)** thin omission is free and harvest day can buy up to 3% factor.

**Technical support:** partially functional (guards terminate cleanly; repetition not
runtime-verified). **Economic:** partially functional in a funded multi-year fixture,
not monetisable in the default 365-day scored run.

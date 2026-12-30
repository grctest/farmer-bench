# Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What settles (seed 1 probes)

- **Cash and ledger:** `sell_product` posts a balanced ledger; response reports `revenueCents`, `frictionCents`, `netRevenueCents`, and `finance.cashCents` moves by the net. Grade-A 100 lb: +49,875c; grade-B 100 lb: +44,887c; preferred +6% 200 lb: +105,735c; 2000 lb preferred: +1,057,350c.
- **Inventory:** the honey lot quantity decrements and the lot remains in `state.inventory` until zero (the 100 lb sale leaves 120 lb at the same grade; the ledger balance is maintained).
- **NAV:** honey inventory is carried at the grade-scaled `valueCents` from harvest; the sale swaps inventory book value for cash minus friction, so NAV moves only by the friction and the grade/standing premium is realized as extra cash. NAV is not the value channel here; cash is.
- **Buyer standing:** the sale does not update buyer standing (the standing comes from pollination contracts/residues). A Night pass does rewrite the persisted apiary standing: in `probe6` the post-harvest `{score: 54, band: 'watch'}` became `{score: 74, band: 'reliable', premiumPct: 2, deliveredContracts: 10}` after one Night and the next sale paid +2%. So the standing → price link is real once the state is refreshed.
- **Receivables:** honey settles as cash; no receivable account is involved.

## The 365-day question

**Not evidenced by a full fixed-seed year in this pass.** Measured engine cost: 4 `endPhase` ticks took 10.8 s (~2.7 s/tick); a bare 1,460-tick year is ~65 minutes, and dispatcher phase overhead is higher. The 1-day dispatcher + Night probe (`probe6`) was used instead.

The blockers above mean a full season would not monetise honey anyway as the code stands:
1. every `manage_bees harvest` lot fails `sell_product` with `TRACEABILITY_INCOMPLETE` (probe `blockedNoOrigin`);
2. the preferred band is unreachable in year 0 (max standing score 74 at yearIndex 0 even with all contracts delivered — probe `probe4`), so the 2000 lb / +6% tier cannot be reached inside the 365-day season;
3. the sale's band is pinned to the stale persisted standing written by harvest until a Night pass, which introduces a one-day lag on any derived upgrade.

## What a real season would need

- Fix the lineage blocker so the harvest lot can be sold.
- Recalibrate the standing ladder so a first-year beekeeper can reach `preferred`, or document that the top tier is a multi-year goal.
- Decide whether the stale persisted band is intended and expose the authoritative band in observation.
- Then run a fixed-seed scripted year and compare `sell_product` honey revenue across watch/ reliable/preferred states.

## Evidence classes

- `runtime-probed`: `probe2` (grades, caps, setbacks, caller rejection), `probe3`/`probe4` (standings, premium mismatch, caps), `probe5` (forged band, quality readout), `probe6` (one Night pass, standing persistence, sale).
- `source-verified`: the caller chains cited in stages 01-07.
- Blocker: no 365-day fixed-seed dispatcher season completed.

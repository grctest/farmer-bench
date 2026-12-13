# Stage 5 - Outcome

Does a fixed-seed year show non-zero cash, NAV and standing with no repeat-day mint?

- Probe command (intended): `bun run farmbench smoke --seed 1` plus a season of hosted
  events, diffing cash, NAV, neighbour standing and event records between the honest and
  forged runs.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only). Ledger legs below are read from
  the posting code.

## Source symbols inspected

- `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` :579-636.
- `src/farmbench/engine/community.ts#adjustNeighbourStanding` and
  `#averageCommunityStanding` :362-372.
- `src/farmbench/tools/registry/diversification.ts:421-560`.
- `src/farmbench/engine/state/invariants-extra.ts:249` - event cap validation.

## Verdict: works with caveats

Works:

- Cash moves by `revenue - labour` per event through real ledger entries, and NAV moves
  through cash.
- Standing moves by the offering's `standingDelta` on the host neighbour
  (`adjustNeighbourStanding`, :605-610), so community standing is a real outcome.
- Daily heads/owner-hour caps and the 40-event cap bound repeats, and the events are
  persisted with ids, so a repeat day cannot mint unbounded cash (the day's cap binds).
- There is no once-key on the posting, but the aggregate caps are the bound; replay is not
  a free mint past them.

Caveats:

- The standing that scales revenue is the forked `neighbours[0]` curve (F66-01), so the
  realized gross and the standing outcome can disagree with the published community
  multiplier.
- The insurance gate can treat a lapsed policy as active (F66-02).
- No runtime run was made, so the year's realized P&L is asserted from source, not
  observed.

Findings: F66-01, F66-02.

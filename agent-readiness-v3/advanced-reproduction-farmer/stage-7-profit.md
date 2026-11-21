# Stage 7 — Profit

## Intended behavior

`lat.md/finance.md` states that money settles nightly through the ledger and scoring reads balances directly; `lat.md/scoring.md` (NAV and outcomes) defines the terminal measure. `README.md` is explicit that a fixed-seed 365-day reference result exists but is not a profitability claim. The persona's question: does a seed-1 season reward assisted reproduction and punish mistiming through conceptions and costs, or is assistance cosmetic?

## What works now

- Protocol and transfer fees are real, balanced ledger postings and reduce cash/NAV (`src/farmbench/engine/advanced-reproduction.ts:105-124`; `lat.md/finance.md#Ledger`). Probe: booking ovsynch deducted `32000` cents; ET deducted `250000` cents.
- `snapshot(run).navCents` is available for post-season scoring (`src/farmbench/engine/facade.ts` snapshot). Both a no-op and a reproduction-focused 365-day dispatcher run completed without crashing (other than the AR-01 adult-purchase path).
- Seed-1 365-day dispatcher probes:
  - No-op: NAV `26,586,000 -> 21,178,013` cents; cash `4,593,345` cents.
  - Reproduction strategy (buy 10 beef cows `1,500,000` cents, book ovsynch `32,000`, attempt ET on a layer herd → rejected `WRONG_SPECIES`, then 365 Night passes): NAV `26,586,000 -> 21,146,013` cents; cash `3,061,345` cents.
  - The NAV gap is exactly `32,000` cents — the protocol fee. The `1,500,000`-cent cow purchase is offset by `valueCents`, but the fee is a pure loss. Cash gap (`1,532,000`) equals purchase plus fee.

## What is broken / missing now

1. **Assistance is cosmetic-to-negative economically (AR-08, Medium).** The year probe shows the reproduction strategy finishing `32000` cents worse than no-op, with no conception-derived revenue. Calving adds `head` but no `valueCents` or saleable lot (`src/farmbench/engine/livestock-breeding.ts:256-266`), and the persona does not market, so the conception edge never reaches NAV. A well-timed protocol is a pure cost in this seed.
2. **Mistimed protocols are not punished distinctly (AR-05).** `scheduleSyncProtocol` clamps `aiDay` to 365 and resolves on that clamped day (`advanced-reproduction.ts:153-163`, `:197-202`); there is no lateness penalty, expiration, or missed-window cost beyond paying the same fee. A late booking is not worse than a timely one except for a shorter wait, which is the opposite of a timing discipline.
3. **Conception is not economically better than plain AI (AR-02).** Even when timed AI succeeds, the net probability (`0.678` ovsynch / `0.711` co_synch) is at or barely above plain observed AI (`0.68`) at ~9-10x the fee (`src/farmbench/engine/livestock-ration.ts:384-402`). The strategy cannot out-earn the natural-service baseline on conception economics.
4. **No genotype-driven price premium (AR-03, AR-07).** Donor EPDs/sire id never reach offspring (`advanced-reproduction.ts:259-341`) and genetics has no term in sale price or NAV (`src/farmbench/engine/livestock-cohorts.ts:1149` hardcodes `0` inbreeding). Even a successful elite-ET calf would be valued identically to a generic calf.
5. **The strategy cannot be sustained across the year (AR-01).** The only breedable window is day 1; no repeat protocol, no second conception, and no herd that ages into breedability. The "full 365-day season" test degenerates into a single day-1 decision plus a long wait.
6. **Probe herds starve before calving.** With no feed/water provisioning, purchased cow head fell to `0` within ~11 days, so even a successful day-1 timed AI (herd `H-003`) could only be shown to calve via a `daysBred` shortcut. The end-to-end "conception -> live calf -> value" chain is not demonstrated by reproduction tools alone.

## Exact fixes

- Give calving an NAV consequence: on `advanceHerdGestation` calving, increase `valueCents` at a published per-head calf rate and/or append a saleable offspring lot; score assisted conceptions through the same path as natural births (AR-08).
- Add a real timing economic: penalize expired/mistimed protocols (no refund, lower efficacy on a compressed interval) and reward a successful within-window conception with a measurable premium; roll `aiDay` across years (AR-05).
- Make timed AI a priced conception advantage (raise synchronized detection efficacy) so expected gain per dollar beats plain AI (AR-02).
- Propagate donor/sire genetics to offspring and expose an EPD/inbreeding premium in valuation (AR-03, AR-07).
- Fix breedable-herd availability across the season (AR-01) so a genuine 365-day multi-service strategy can be measured, and publish baseline NAV for a feed-maintained assisted-reproduction strategy in `docs/reference/`.

## Findings

AR-08, AR-05, AR-02, AR-03, AR-07, AR-01.

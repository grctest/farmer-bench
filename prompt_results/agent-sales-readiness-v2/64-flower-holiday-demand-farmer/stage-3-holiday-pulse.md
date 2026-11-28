# Stage 3 — Holiday pulse

**Stage verdict: works; uncalibrated.** **Evidence: source-verified.**

Intent: `lat.md/events-markets.md#Markets and risks#Markets and prices`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` on day 45 and day 130; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent); committed proxy delta 4,946c seed 3 (**committed-artifact**) is not split by pulse day, and the pulse amplitude is an unverified literal (F-02).
- Source symbols inspected: `engine/markets.ts#DEFAULT_PRICE_PROFILES` (`:247-356`) — `cut_flowers` peak day 45 / base 650c (`:344-349`), `sunflower_flowers` peak day 130 / base 900c (`:350-355`); `#seasonalMarketFactor` (`:433-457`); `:520-526` applies the target to the close.

Flower-specific pulses reach the quoted close. The "no flower profile" finding is **fixed**; the remaining defect is provenance/calibration (F-02).

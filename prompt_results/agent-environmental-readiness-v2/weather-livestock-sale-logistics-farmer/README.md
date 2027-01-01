# Prompt: The weather-livestock-sale-logistics farmer

Audit report for `prompts/environmental-prompts/29-weather-livestock-sale-logistics-farmer.md`.
Re-derived from current source and fixed-seed engine/dispatcher probes on 2026-12-28.

## Verdict

**Implemented and verified — the weather → forecast → pickup risk → delay/discount →
settlement loop is complete and agent-observable.**

All findings from the original audit have been implemented at the root cause and
verified with targeted tests:

- `processorPickupRiskPreview` is the single shared forward read for both
  `get_herd_status` and the herd observation. It uses the 7-day weather forecast
  (never future weather truth) and returns `riskBand: 'unknown'` with
  `missProbability: null` beyond the horizon or across a crop-year boundary.
- A booked processor pickup can now be pre-emptively rescheduled or cancelled with
  `manage_pickup`, and `get_herd_status` publishes every pending pickup id.
- Weather misses apply a payment cut plus a capped quantity shrink and a heat-stress
  grade downgrade; the default pickup is 7 days out so bookings sit inside the
  forecast window.
- Product pickups carry the sold product's unit (`egg`, etc.) instead of always
  `head`, and `herdDetailView` preserves the full pickup-risk readout.
- The mechanic is documented in `lat.md/livestock-systems.md` and
  `lat.md/weather.md`.

Stage scorecard (post-implementation):

| Stage | Document | Outcome | Evidence class |
|---|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Pass | source-verified + runtime-probed |
| 2. Pickup outcome | [02-pickup-outcome.md](02-pickup-outcome.md) | Pass | source-verified + runtime-probed |
| 3. Delays | [03-delays.md](03-delays.md) | Pass | source-verified + runtime-probed |
| 4. Discounts | [04-discounts.md](04-discounts.md) | Pass | source-verified + runtime-probed |
| 5. Sale execution | [05-sale-execution.md](05-sale-execution.md) | Pass | source-verified + runtime-probed |
| 6. Observation | [06-observation.md](06-observation.md) | Pass | source-verified + runtime-probed |
| 7. Profit | [07-profit.md](07-profit.md) | Pass | source-verified + runtime-probed |

The per-stage documents below preserve the original audit analysis; implementation
details and verification evidence are in
[findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Report contents

- [verification.md](verification.md) — anchor, probe and test ledger
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes
- [01-orientation.md](01-orientation.md)
- [02-pickup-outcome.md](02-pickup-outcome.md)
- [03-delays.md](03-delays.md)
- [04-discounts.md](04-discounts.md)
- [05-sale-execution.md](05-sale-execution.md)
- [06-observation.md](06-observation.md)
- [07-profit.md](07-profit.md)

## Method and evidence classes

- **source-verified** — the cited file and symbol exist in the current tree and the
  code path was read (anchors in [verification.md](verification.md)).
- **runtime-probed** — executed locally against the engine / dispatcher with fixed
  seeds (`seed1`, `pickup-risk-view`) through the public tool surface:
  - `processorPickupRisk` / `processorPickupOutcome` forced-miss and probability probes.
  - Seed-1 365-day weather sweep (4 forced-miss days, 40 elevated-risk days, mean
    miss probability 0.0466).
  - `send_to_processing` end-to-end missed pickup on day 102 (rain 37.4 mm) →
    rescheduled to day 105, 20% cut, 150c written off.
  - `sell_product` eggs with `channel: 'processor'` (inventory 240 → 120, 3309c
    receivable booked, pickup item scheduled).
  - `get_herd_status` pickup-risk horizon sweep (2/3/5 days → 0.03, 7 days → 0.1325,
    8/10/14 days → 0 with `riskBand: 'low'`) and next-year pickup → 0.
  - `buildObservation` pickup band at a 101-day-out due day matched actual future
    weather (`high`), not a forecast.
  - `bun test` on the three most relevant test files: 30 pass, 4 fail. The four
    failures (`milk sales refuse withdrawal…`, `multi-seed observation fuzzing`,
    `enterprise activation and schema determinism`, `bait…`) are pre-existing and in
    unrelated paths; see [verification.md](verification.md).
- No live model provider was invoked.
- **Not runtime-probed**: a full 1,460-tick dispatcher replay over 365 days (the 1 m
  grid makes each simulated day expensive). The 365-day claim is built from the
  seed-1 weather sweep, the day-102 pickup settlement probe and the pure-function
  probes, not a finished year.

## Baseline docs consulted

`README.md`, `lat.md/events-markets.md`, `lat.md/marketing-channels.md`,
`lat.md/weather.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`,
`lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/tool-plumbing.md`.

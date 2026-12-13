# Gate 10 — Repeatable and economical (barley)

Verdict: **partially supported**.

## Trace tuple

- Public action: run a second barley season on the same field.
- Handler: year rollover keeps `fieldHistory`; planting clears/creates a new stand; rotation
  quality reads the history (`crop-quality.ts#refinedRotationQualityFactor`).
- Engine mutation: second-season stand is independent; seed/N/fuel costs recur; rotation factor
  applies once at planting.
- Guard paths: `plowRequiredNext` does not apply to barley (root crops only); field occupancy
  prevents a second planting before harvest; failed-stand replant is gated by
  `replantTriggered` and `replantEconomics`.
- Scheduler/Night: `market-system.ts` and `advanceStoredCropQuality` are bounded per day.
- Observation: replant advice; rotation warning on planting (`rotation_interval_short`).
- Recovery: terminate and rotate, or accept the priced rotation penalty.
- Buyer/disposal: as gate 8.
- Ledger/NAV: each season posts independently; no carry of a stale stand.
- Exact symbols: `timing-curves.ts#replantTriggered`, `#replantEconomics`,
  `crop-quality.ts#refinedRotationQualityFactor`.
- Evidence class: **source-verified**.

## Caveats

- A second season was not run; harness-fault freedom is a runtime property and is not claimed.
- Support cost (seed, N, fuel, drying) is separate from viability; the economic result is not
  re-probed.
- Rotation pressure from a preceding cereal is only partly wired (BG-4).

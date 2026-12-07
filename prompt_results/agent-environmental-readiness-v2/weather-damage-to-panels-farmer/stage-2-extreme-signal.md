# Stage 2 — Extreme signal

Can hail, derecho and blizzard actually occur with real intensity
(`CALIBRATED_EXTREMES`, `extremeEnabled`)?

## Verdict: Partially functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `get_extreme_outlook` (`src/farmbench/tools/registry/events.ts:101`); `CALIBRATED_EXTREMES` (`calibrated-weather.ts:315`) |
| Reachable | Yes | Metadata and tool |
| Executed | Partial | Only `heat_dome` consults `extremeEnabled` |
| Effective | Partial | Catalog probabilities, not calibrated bands, drive most events |
| Observable | Yes | Declared trigger, live band, aspirational flag |
| Settled | n/a | Metadata |
| Repeatable | Yes | Deterministic |

## Per-stage trace

- `CALIBRATED_EXTREMES` publishes return intervals and severity bands
  (`src/farmbench/engine/calibrated-weather.ts:315-399`).
- `extremeEnabled` is consulted at exactly one site, for `heat_dome`
  (`src/farmbench/engine/events.ts:646`; grep shows no other caller).
- `derecho` and `heat_dome` are flagged `aspirational`, and the declared 75 mph /
  35 °C × 5-day triggers are unreachable under the live generator
  (`calibrated-weather.ts:326-330`, `358-362`; `lat.md/weather.md:15`).
- Live-hazard enforcement is opt-in (`liveHazardTriggersEnabledFor`, per
  `weather.md:15`).
- Actual event probabilities come from `catalog/data/events/events.json`
  (hail 0.20, storm 0.35, blizzard 0.25, derecho 0.057) and severity from
  `events-breadth.ts#eventMagnitude`, per `lat.md/events-markets.md:31`.

## What works

Events do occur and carry bounded severity magnitudes; the outlook tool honestly
labels aspirational extremes.

## What is broken/missing

The calibrated bands are mostly descriptive metadata rather than the live driver
(M1).

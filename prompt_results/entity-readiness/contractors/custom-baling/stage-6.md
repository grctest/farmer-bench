# Stage 6 — Quality of service and enabling-tool gates

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Curing/swath moisture and wet-baling risk remain farmer gates | `forage.ts#baleForage:651-695` (`WET_BALING_COMBUSTION_RISK`, `PREREQUISITE`, moisture factor) | source-verified | Present on immediate hire |
| Caller hay-quality label cannot override weather/crop state | `forage.ts:689-695` (`settledQuality` from windrow, can only discount) | source-verified | Present |
| Observation names next enabling action | `observe-alerts.ts:1636-1657` (bale alert names `manage_forage`/`get_contractor_market`/`cancel_contractor_booking`) | source-verified | Present for bookings |

## Trace
On an immediate hire with a windrow, `baleForage` refuses above the severe-moisture threshold (`forage.ts:665-667`), refuses an uncured swath unless salvage conditions hold (`668-672`), checks storage id and lot cap (`673-677`), and prices with state-derived quality and moisture factors (`682-695`). A blocked bale emits `FORAGE_BALE_BLOCKED` and the handler refuses without charging (`machinery.ts:2781-2797`). So quality risk stays with the farmer in the sense that the windrow's weather-driven state determines the outcome; the *presence* of a real lot means the service is not strictly recorded-only (BA-02). The compact alert for a bale booking explicitly says curing/moisture risk stays with the farmer (`observe-alerts.ts:1654`).

## Verdict
**Partially functional** — quality gates are live and state-derived; the recorded-only framing is inaccurate for immediate hires.

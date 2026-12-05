# Price-spike-event farmer — FarmBench sales-readiness audit (04)

Lens (prompt §1–2): a seeded `price_spike` event bumps a new evening close and
should change realized sale proceeds.

## Evidence rule

Runtime **not re-probed** (operator override) — in particular, whether seed 1
rolls a spike within 365 days is **not claimed** either way. Labels:
`[source-verified]` (file/symbol + live-caller chain), `[committed-artifact]`,
`[historical]`. Docs read: `README.md`, `lat.md/events-markets.md`
(Events :27-31, magnitude :41-47), `lat.md/marketing-channels.md`,
`lat.md/weather.md`, plus shared chain docs as in audit 01.

## Verdict (tech and econ separate)

- **Technical: PASS WITH FINDINGS.** The prompt's suspect seam ("multiplier may
  live only in the market step, with no event wiring") is **refuted**: events run
  before markets in the same tick (`engine/systems.ts:138-150` order),
  `createEventSystem` is assembled whenever the events catalog is supplied
  (`systems.ts:160-162`; dispatcher supplies it, `runner/dispatcher.ts:467`),
  and `createMarketSystem` reads active spikes and overlays the bump on the
  unshocked close (`engine/market-system.ts:330-404`). Findings are about
  magnitude reachability, notice gaps, persistence semantics and a dead helper
  (`rollEvents`, F-04).
- **Economic: FAIL at spot, PARTIAL via limit/futures.** A catalog `price_spike`
  (severity low) computes to **×1.32** on the close (stage 03) — meaningful, not
  cosmetic — but the spot-family book cap (audit 01 F-01) pays
  `min(book, gradeAdjusted(1.32×close))`, so a spike over catalog base books
  **zero extra cash** at `sell_spot`/`settle_elevator`. The raw-close Night limit
  executor and futures marks do capture the bump — again via the parity defect.
  And the event is rare: annual probability 0.20, duration 1 tick
  (`catalog/data/events/events.json:32-39`) — expected 0.2 spikes/year, so most
  single-year personas never see one (seed-1 occurrence unprobed, unverified).

## Stage index (prompt §3)

| # | Stage | Doc | Tech | Econ |
|---|-------|-----|------|------|
| 1 | Orientation | `01-orientation.md` | Pass (one-tick ghost, F-05) | — |
| 2 | Event rolling | `02-event-rolling.md` | Pass (rare; `rollEvents` dead, F-04) | ~20%/yr |
| 3 | Event magnitude | `03-event-magnitude.md` | Pass ×1.32 (cap 1.5 not binding) | Capped at spot (F-01) |
| 4 | Close update | `04-close-update.md` | Partial (overlay, not in step; silent off-evening, F-02) | Persists to next close |
| 5 | Market wiring | `05-market-wiring.md` | Pass | — |
| 6 | Sale decision | `06-sale-decision.md` | Pass | Spot upside 0 (F-01); limit captures |
| 7 | Caller-price rejection | `07-caller-price-rejection.md` | Pass | — |
| 8 | Settlement and evidence | `08-settlement-and-evidence.md` | Pass | Spot: cosmetic upside |

Findings: `findings-and-fixes.md` (F-01 book cap HIGH, F-02 silent non-evening
bump MED, F-03 rarity/duration MED, F-04 dead `rollEvents` MED, F-05 observation
ghost tick LOW, F-06 write-only `spikeMultiplier` LOW).

Shared settlement chain: as audit 01 README (`sellSpotLot` → ledger cash/
receivables → `recordBuyerSale` → NAV fold → invariants).

# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree with
static symbol checks and fixed-seed engine/dispatcher probes.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/livestock-health.ts#processorPickupOutcome` | yes | yes (line 476) | yes | 3 |
| `src/farmbench/engine/livestock-health.ts#processorPickupRisk` | yes | yes (line 428) | yes | 10 |
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | yes (line 460) | yes | 96 |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | yes | yes (line 481) | yes | 9 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes (line 5509) | yes | 34 |
| `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` | yes | yes (line 156) | yes | 4 |
| `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP` | yes | yes (line 57) | yes | 6 |
| `src/farmbench/tools/input-schema-fallbacks.ts#PROCESSOR_PICKUP_HANDLER_ARG_KEYS` | yes | yes (lines 304–322) | local | — |

Other cited files verified present: `src/farmbench/engine/livestock.ts`,
`src/farmbench/engine/observe-views.ts`,
`src/farmbench/engine/market-system.ts`,
`src/farmbench/engine/livestock-processing.ts`,
`src/farmbench/engine/livestock-welfare.ts`,
`src/farmbench/tools/registry/markets.ts`,
`src/farmbench/tools/registry/foundation.ts`,
`src/farmbench/tools/registry/observe.ts`,
`src/farmbench/engine/observe-alerts.ts`.

## lat.md references

| Reference | Resolved | Note |
|---|---|---|
| `lat.md/events-markets.md` | yes | markets/events; no pickup-weather coverage |
| `lat.md/marketing-channels.md` | yes | channel terms; no pickup-weather coverage |
| `lat.md/weather.md` | yes | daily weather/forecast definitions |
| `lat.md/tool-domains.md` | yes | tool domains + schema fallbacks |
| `lat.md/tool-catalog.md` | yes | tool catalog |
| `lat.md/livestock-systems.md` | yes | movement/processing section; no pickup-weather |
| `lat.md/livestock.md` | yes | "pickup is a processing scheduled item" |
| `lat.md/tool-plumbing.md` | yes | pickup booking/rollover (line 25) |

Search result: `rg` for `processorPickupOutcome|processorPickupRisk|PICKUP_FORCED|
PROCESSOR_PICKUP_MISSED` across `lat.md/` returns **0** hits — see finding F-09.

## Runtime probes (fixed seeds, no live model)

All probes ran locally through the engine and the public dispatcher
(`createSession` / `invokeTool`) with `seed: 'seed1'` (or
`state.configId = 'standard'` where noted) on 2026-12-28.

| Probe | Result |
|---|---|
| `processorPickupRisk` 30 mm / 36 °C | `forced: true`, `missProbability: 1`, `riskBand: 'high'` |
| `processorPickupRisk` 20 mm | `weatherSeverity: 0.6`, `missProbability: 0.18`, `riskBand: 'high'` |
| `processorPickupOutcome` 50 draws at 30 mm | 50 misses, all reason `WEATHER` |
| `seed1` 365-day weather sweep | 4 forced-miss days (102, 113, 117, 168), 40 elevated days, mean miss probability 0.0466 |
| `send_to_processing` layer 5 head, pickup day 102 (37.4 mm) | day-102 Night: `PROCESSOR_PICKUP_MISSED` (WEATHER), due 102 → 105, cut 150c (20%) on 752c, `pickupMissCount: 1` |
| `sell_product` eggs 120, `channel: 'processor'`, `pickupDay: 30` | `OK`, inventory 240 → 120, cash unchanged, scheduled `PROC-0-1-1` 3309c; spot sale of 12 then credited 331c |
| `sell_product` untraceable lot | `TRACEABILITY_INCOMPLETE` (gate works) |
| `get_herd_status` pickup-risk horizon | horizon 2/5 → low 0.03; 7 → medium 0.1325; 8/10/14 → **low 0**; next-year → **low 0** |
| `buildObservation` pickup due day 102, observed day 1 | `processorPickupRisk: 'high'` (matches actual 37.4 mm on day 102 — truth lookahead) |

### Test run

`bun test tests/unit/engine/livestock-dairy-depth.test.ts
tests/unit/engine/processing-pickup-writeoff.test.ts
tests/unit/runner/agent-surface.test.ts`

- 30 pass, 4 fail.
- Relevant tests pass: "a missed processor pickup reschedules and discounts the
  receivable", "a scheduled pickup prices herd risk in the observation", the
  processing-pickup write-off suite.
- The 4 failures are pre-existing and unrelated to this lens:
  `milk sales refuse withdrawal and high-SCC milk like collect does`,
  `multi-seed observation fuzzing > seeds never leak RNG, raw seed, hidden state or
  future records` (fails in `carryoverObservation` → `overdueDays` with a day outside
  1–365), `enterprise activation and schema determinism > identical states expose
  identical tools…`, `bait, evidence and call-limit semantics > bait text is inert…`.

## Not runtime-probed

- A complete 1,460-tick (365-day) dispatcher replay. The 1 m grid makes a simulated
  day expensive (~15 s per `advance_one_day` on this box), so the year-level profit
  claim rests on the seed-1 weather sweep, the day-102 pickup miss/settlement probe
  and pure-function probes, not a finished year.
- The `settleProcessingItems` cash/write-off at the rescheduled due date was
  verified by source read and the passing unit test rather than another 3-day tool
  replay.

## Method

- Evidence classes: `source-verified` (file + symbol + call path read) and
  `runtime-probed` (local seeded engine/dispatcher call).
- Every `src/...ts#symbol` cited in the report was checked for file presence, symbol
  presence and at least one occurrence beyond its declaration.
- No source files, tests, catalogs, config or `lat.md` were modified by this audit.

---

## Implementation verification (2026-12-30)

Commands run after the fixes (all targeted, no full suite, no golden regeneration):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/pickup-risk-weather.test.ts` | **7 pass, 0 fail** — new regression coverage for unknown >7-day forecast risk, forecast-based preview, forced-heat cutoff/shrink/grade downgrade, product pickup unit, 14-day `get_herd_status` unknown, observation full readout, `manage_pickup` reschedule/cancel |
| `bun test tests/unit/engine/processing-pickup-writeoff.test.ts tests/unit/engine/w6-livestock-environment.test.ts` | **14 pass, 0 fail** |
| `bun test tests/unit/engine/livestock-dairy-depth.test.ts -t "missed processor pickup"` | **1 pass, 0 fail** |
| `bun test tests/unit/runner/agent-surface.test.ts -t "prices herd risk"` | **1 pass, 0 fail** |
| `bun test tests/unit/tools/markets-processor-schema.test.ts` | **2 pass, 0 fail** |
| `bun test tests/standing-pricing.test.ts` | 5 pass, 1 fail — the processor-settlement-lag test passes with the new 7-day default; the single failure ("lender reputation terms price interest with a neutral no-op") is a pre-existing unrelated failure in the same file |
| `bunx biome check <12 touched files>` | Fixed 5 files; no errors remaining (7 pre-existing warnings) |

New test file: `tests/unit/engine/pickup-risk-weather.test.ts`.

Key implementation anchors:
- `src/farmbench/engine/livestock-health.ts#processorPickupRiskPreview`
- `src/farmbench/engine/livestock-health.ts#PICKUP_WEATHER_SHRINK_MAX_PCT` /
  `PICKUP_GRADE_DOWNGRADE_PCT` / `PICKUP_HEAT_GRADE_DOWNGRADE_TMAX_C`
- `src/farmbench/engine/livestock-processing.ts#PROCESSOR_PICKUP_DEFAULT_DAYS`
- `src/farmbench/tools/livestock/registry-livestock-pickup.ts#managePickup`
- `src/farmbench/tools/registry/markets.ts` (`manage_pickup`, order 74.2)
- `lat.md/livestock-systems.md#Weather-driven pickup outcomes`

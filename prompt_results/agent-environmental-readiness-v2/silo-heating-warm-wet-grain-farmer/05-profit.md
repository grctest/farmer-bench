# Stage 5 — Profit (warm wet year vs aerated counterfactual, event gate)

## Scope

Does a fixed-seed warm wet year show a real bushel loss versus an aerated counterfactual,
and does the (proposed) `silo_heating` event gate match the risk predicate?

## What the docs promise

- `lat.md/crops.md#Yield and harvest` prices stored moisture and shrink.
- `lat.md/machinery-labor.md#Machinery, labor, and stores` defines the storage assets and
  the Night effects that constrain them.
- `lat.md/weather.md#Daily weather` supplies the seeded ambient temperatures and humidity
  that set the aeration equilibrium.
- `lat.md/environmental-systems.md#Environmental readiness integration` requires the
  effects to settle in a standard 365-day run and appear in the alert/observation surface.

## What the code does

- The Night heating path is the only real heating consequence: `market-system.ts` debits
  `siloHeatingLossBu` (2 bu per 1,000 bu per affected Night at the current 0.002 rate), posts
  a `Market realized loss:heating` balanced entry and appends an `SILO_HEATING` notice.
- `silo_heating` is not in the events catalog
  (`src/farmbench/catalog/data/events/events.json` has no `silo_heating` row) and
  `src/farmbench/engine/events.ts#createEventSystem` only rolls catalog rows:
  `SILO_HEATING_EVENT_PROPOSAL` (`storage-logistics.ts:1264`) is an unwired proposal.
- Its `rollRule` fields are references to `SILO_HEATING_GRAIN_THRESHOLDS` and
  `SILO_HEATING_OILSEED_THRESHOLDS`, so the would-be event and `siloHeatingRisk` cannot
  disagree. The live notice and the live bushel loss also share one boolean, so they cannot
  disagree.

## Runtime probe (fixed seed 1)

### Full 365-day day-1 hold — `probes/probe-profit.seed1.ts` / `.out`

A 1,000 bu corn lot at 22%, 25 C, wet clock 30/72 in a probe bin from day 1 to day 365:

| Policy | Actions | End moisture | End qty | `SILO_HEATING` notices | Notice bu | Heating ledger | Sale proceeds | Net of spend |
|---|---|---|---|---|---|---|---|---|
| `hold-wet` | 0 | 22% | 21 bu | 365 | 51 bu | 25,500c (42 postings) | 2,079c | 2,079c |
| `aerate-when-heating` | 1 OK (2,880c) | 19.2% | 21 bu | 0 | 0 | 0 | 2,554c | −326c |
| `dry-at-day-1` | 1 `VALIDATION_ERROR` | 22% | 21 bu | 365 | 51 bu | 25,500c | 2,079c | 2,079c |

### Harvest-day hold (full 365-day season, harvest day 250 → settle day 365) — `probes/probe-profit-storage-window.seed1.ts` / `.out`

| Policy | Actions | End moisture | End qty | Notices | Notice bu | Heating ledger | Sale | Net of spend |
|---|---|---|---|---|---|---|---|---|
| `hold-wet` | 0 | 22% | 31 bu | 114 | 49 bu | 24,500c | 3,069c | 3,069c |
| `aerate-when-heating` | 1 OK | 19.5% | 34 bu | 1 | 2 bu | 1,000c | 4,054c | 1,174c |
| `weather-aeration` | 3 OK + 10 `VALIDATION_ERROR` | 15.4% | 31 bu | 0 | 0 | 0 | 4,725c | −3,915c |
| `dry-at-harvest` | 1 `VALIDATION_ERROR` | 22% | 31 bu | 114 | 49 bu | 24,500c | 3,069c | 3,069c |
| `dry-no-wet-clock` (synthetic) | 1 OK (76,119c) | 15% | 802 bu | 0 | 0 | 0 | 302,398c | 226,279c |

- `aerateMinusHoldQuantityBu` on day 1–365 = 0 bu; on day 250–365 the heating-only aeration
  kept +3 bu but was net −1,895c because the fan cost exceeded the heating saving and the
  wet-bin spoilage still consumed the pile.
- The real dry call is the only policy that would preserve the grain (+771 bu / +223,210c
  over the hold, and 802 bu at settlement) and it fails with the `INVARIANT_VIOLATION`
  described in stage 4.
- Event wiring: `siloHeatingInEventsCatalog: false`,
  `proposalGrainGateMatchesRisk: true`, `proposalOilseedGateMatchesRisk: true`.

## Interpretation

- The heating loss is real and measurable at the ledger level: a warm wet year loses 49–51
  bu to the heating path (24,500–25,500c at the probe's 500c/bu book value).
- The heating loss is not what destroys the lot — wet-bin spoilage is (the hold leaves only
  21–31 bu of 1,000). The mitigation that actually turns the year profitable (dry to 15%)
  is blocked by F-01; aeration at the heating threshold cannot reach it.
- The event gate matches the risk predicate at the constant level, but the event never
  rolls (F-04).

## Outcome

**Partially works** — the loss and its price are real; the profit lens is blocked because
the remedy that would earn it is unreachable, and the `silo_heating` event never rolls.

## Evidence

- Evidence class: `source-verified` + `runtime-probed`
- Probes: `probes/probe-profit.seed1.ts` / `.out`,
  `probes/probe-profit-storage-window.seed1.ts` / `.out`
- Outcome: **blocked (F-01) / partial**

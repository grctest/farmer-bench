# Stage 2 — Age proxy

## Scope

`machineAgeYears`: does it derive age from hours, and is the result used
anywhere beyond display?

## Verdict

**Live, not display-only — but the calendar-age branch is effectively
unreachable, so hours *are* the age authority for almost every machine.**

`machineAgeYears` (`src/farmbench/engine/machinery.ts#machineAgeYears`) is
`Math.floor(engineHours / 1000)`. Live callers:

- `realisticResaleValueCents` (`machinery.ts#realisticResaleValueCents`) when no
  as-of clock is passed, feeding `machineSaleQuoteCents` and the opening-fleet
  resale.
- `machineAgeYearsAt` (`machinery.ts#machineAgeYearsAt`) as the fallback when the
  machine has no `acquisitionYearIndex`/`acquisitionDay` stamp.

`machineAgeYearsAt` prefers a full acquisition date and falls back to the hours
proxy. A seed-1 probe on `row_crop_tractor_150` (5,800 h) confirmed
`machineAgeYears(5800) === 5`, `machineAgeYearsAt(unstamped) === 5`, and — once a
date is stamped — `machineAgeYearsAt(stamped, {yearIndex:0,day:1}) === 0` and
`=== 3` three years later.

The problem is that **only `bulk_tank` receives an acquisition stamp**:
`buy_machine` (`src/farmbench/tools/registry/machinery.ts`, used/new machine
literal) and the lease path stamp `acquisitionYearIndex`/`acquisitionDay` only
when `equipment.id === 'bulk_tank'`. The opening fleet carries no stamp at all
(seed-1 probe: every one of the 10 opening machines has
`acquisitionYearIndex === undefined`).

## Age feeding value

`realisticResaleValueCents` → `appraisalResaleCents`
(`src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`):

- `wear = min(0.6, engineHours / 5000)`
- `aging = min(0.4, ageYears * 0.05)`
- `afterWear = appraisal × (1 − wear − aging)`, then the 0.25 used-sale haircut

A pure-helper probe with a stamped machine (same hours) showed the age branch
moves the quote: 1,140,000c at age 0 vs 712,500c at age 3, while the unstamped
hours-proxy value is 427,500c.

## What is broken for an agent

- Purchased non-tank machines never age on the calendar; the "age" input is
  really only a second reading of engine hours.
- Because the hours proxy feeds *both* `wear` and `aging`, an unstamped high-hour
  machine is penalised twice: `row_crop_tractor_150` (5,800 h) prices at 427,500c
  via the hours proxy (wear 0.6 + aging 0.25) but `auctionRealisedGrossCents`
  deliberately zeroes unstamped age and would start from ~1,140,000c. Direct
  sale and auction price the same machine very differently.

## Fixes

- Either stamp `acquisitionYearIndex`/`acquisitionDay` on **every** machine
  purchase and lease in `buy_machine`/`lease_machine`, and on the opening fleet
  in `scenario.ts`, or delete the acquisition branch of
  `machineAgeYearsAt` and document hours as the sole age authority.
- Do not charge the hours proxy twice: have `appraisalResaleCents` callers pass
  `ageYears: 0` (as `auctionRealisedGrossCents` already does) when no acquisition
  date is stamped, so wear and aging are not both derived from hours.

## Evidence

| Claim | Evidence |
|---|---|
| `machineAgeYears` has live callers | `source-verified` — `realisticResaleValueCents`, `machineAgeYearsAt` |
| Opening fleet has no acquisition stamp | `runtime-probed` (`--seed 1`) |
| Only `bulk_tank` gets a date stamp on buy/lease | `source-verified` — `machinery.ts` buy/lease literals |
| Age depresses a stamped quote (1,140,000 → 712,500) | `runtime-probed` (pure helper, seed 1) |
| Hours double-counted in the hours proxy | `runtime-probed` + `source-verified` — `appraisalResaleCents` |

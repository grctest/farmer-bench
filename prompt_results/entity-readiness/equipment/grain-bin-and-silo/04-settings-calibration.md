# Stage 4 — Settings and calibration

**Stage verdict: Fully functional for bin prep; prep is a paid, dated action consumed at Night.**

## Evidence matrix

| Check | Result | Source | Evidence |
|---|---|---|---|
| `prep_bin` costs 2,500¢ | yes — `BIN_PREP_COST_CENTS = 2_500`; debits `storage`/credits `cash` | `storage-logistics.ts:509`; `storage.ts:917-934` | source-verified |
| Costs two owner hours | yes — `BIN_PREP_OWNER_HOURS = 2`; added to `wellbeing.workedHoursToday`; 16 h cap | `storage-logistics.ts:511`; `storage.ts:901-915`, `:950-966` | source-verified |
| Fresh for 180 days | `BIN_PREP_FRESH_DAYS = 180`, absolute `yearIndex*365+day` arithmetic | `:501`, `:804-835` | source-verified |
| 0.6 / 0.45 / 1.0 multipliers consumed at Night | yes | `:503-507`; `market-system.ts:644` | source-verified |
| Freshness decays from recorded day | yes — `binPrepStampMatchesYear`, `binPrepFreshDaysRemaining` | `:804`, `:876` | source-verified |
| Stale/future/absent → 1.0 | yes | `:837-868` | source-verified |
| Caller cannot claim a prepped bin | yes — stamp read from `state.structures`; no caller prep arg | `storage.ts:830-887` | source-verified |
| Rebait path resets bait & posts cost | `manage_storage action=bait` → `baitStoragePests` (4,000¢, 90-day) | `storage.ts:2610-2627`; `storage-logistics.ts:676` | source-verified |
| Re-prep same day is idempotent | yes — returns `alreadyPrepped`, cost 0 | `storage.ts:848-868` | source-verified |
| Empty-ish requirement for prep | yes — `BIN_PREP_EMPTY_FRACTION = 0.02` | `storage.ts:876-891` | source-verified |
| Prep is a direct action, not a work order | note — no scheduler binding | `storage.ts:830` | source-verified |
| Moisture meter/aeration equilibrium read from state | yes — `aerationEquilibriumMoisturePct` from resolved weather; fan rate engine-owned | `drying.ts:2478`; `storage.ts:1795-1840` | source-verified |

## Trace

| Link | Symbol |
|---|---|
| Public tool | `manage_storage` actions `prep_bin`, `bait`, `bin_prep_status`, `aerate`, `set_drying_temp` |
| Handler | `prepBin` (`storage.ts:830`), `binPrepStatus` (`:997`), `bait` dispatch (`:2610`) |
| Engine | `binPrepSpoilageMultiplier`, `binPrepStampMatchesYear`, `binPrepFreshDaysRemaining`, `baitStoragePests` |
| Persisted | `structure.lastBinPrepYearIndex`, `lastBinPrepDay`, `binBaited`, `pestPopulation`, `lastBaitYearIndex/Day` |
| Invariants | `assertBinPrepRecord` (`invariants.ts:797`) — paired year/day, bounded, boolean bait |
| Night caller | `market-system.ts:644` (prep multiplier), `advanceStoragePestsNight` via infrastructure Night |
| Observation | `bin_prep_status`, `grainStorageView.prepFreshDaysRemaining`, `binBaited` |
| Ledger | `postLedgerEntry` on prep (2,500¢), bait (4,000¢), aeration fan (120¢/h) |

## Notes

- Prep is an instant paid chore, not a timed work order; the prompt's
  "timed action" is only partly true (owner hours are charged, no scheduler
  order is created). Recorded as an observation, not a separate finding.
- `aerate` ignores caller air/fan/cost keys and echoes them (`storage.ts:1814-1820`).

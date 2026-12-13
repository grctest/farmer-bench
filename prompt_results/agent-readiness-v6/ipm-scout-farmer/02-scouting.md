# Stage 2 - Scouting

**Verdict: Both paths functional in source. The free walk is a documented free read; the paid visit charges cash and owner hours. One Medium gap: a zone-scoped walk writes a field-level record.**

Two public paths exist by design (`lat.md/precision-agronomy.md`: "Free field walks also persist bounded, same-day-unique observations"):

- `scout_field` (field_work): free, phase `*`, no capacity or cash, needs a planted stand, writes one bounded field-scouting entry plus a full advisory block.
- `scout_field_visit focus=pest|weed|...` (info economy): charges `1,500¢ + 25¢/acre`, consumes `0.5 + acres/160` owner hours (0.5..4), produces a noisy observation with precision, writes both `info.scoutingHistory` and the field history.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `scout_field` | `field-work.ts` entry order 17.5 (`:690-1065`) | source-verified |
| Exposed | `scout_field_visit` | `info-economy.ts` invoke (`:600-756`) | source-verified |
| Reachable | walk needs stand | `NO_CROP` (`field-work.ts:730-737`) | source-verified |
| Reachable | visit needs cash and owner hours | `INSUFFICIENT_FUNDS` (`info-economy.ts:630-637`), `ownerHoursError` (`:639-641`) | source-verified |
| Executed | record creation | `createScoutingRecord` (`scouting.ts:251`) and `appendScoutingRecord` (`:276`) | source-verified |
| Effective | fees and hours | `scoutingCostCents` (`:34-39`), `scoutingOwnerHours` (`:42-50`) | source-verified |
| Effective | noise by focus and sensor/subscription | `ERROR_PROFILES` (`:155-186`), `scoutingObservation` (`:189-248`), `noiseMultiplier` clamps 0.15..1 | source-verified |
| Effective | walk noise is a fixed ±12% band scaled by sensors | `noiseFor` (`field-work.ts:855-870`) | source-verified |
| Effective | record identity | walk: `SCOUT-<field>-<year>-<day>-<seq>` with sequence bump (`field-work.ts:906-928`); visit: counts all retained records (`info-economy.ts:655-659`) | source-verified |
| Effective | zone scope | walk: zone validated and components overridden (`field-work.ts:709-730`, `:749-756`); visit has no zone scope | source-verified |
| Observable | treatment advice consumed by spray gate | walk writes `treatment` from `epidemiology` (`field-work.ts:929-946`); gate reads it (`field-work-resistance.ts:198-221`) | source-verified |
| Settled | paid visit posts cash + hours | `payCash` + `addOwnerHours` (`info-economy.ts:719-723`) | source-verified |
| Repeatable | same-day uniqueness | sequence derived from existing history (`field-work.ts:906-928`) | source-verified |
| Runtime | a scouting round | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Paid visit is priced and time-bounded | `SCOUTING_BASE_FEE_CENTS`, `SCOUTING_CENTS_PER_ACRE`, owner-hour clamp (`scouting.ts:20-28`) | source-verified |
| Free walk charges nothing | no ledger or hours call in the `scout_field` handler | source-verified |
| Walk record has no zone tag | `scoutingEntry` fields (`field-work.ts:930-946`) | source-verified |
| Zone override replaces all three components | `scopedComponents` (`field-work.ts:750-756`) | source-verified |
| History is bounded at 12 | `field-work.ts:947-950`, `scouting.ts:281-284` | source-verified |

## Gaps

- **IPM-02 (Medium):** a zone-scoped `scout_field` writes a field-level history entry whose `pressure` is the zone's maximum component (`field-work.ts:749-756`, `:930-946`). The spray threshold gate (`field-work-resistance.ts:118-221`) and `pestObservationAlerts` (`pests.ts:634-700`) read that entry as if it covered the whole field, so one hot zone can justify (or, when low, block) a whole-field spray decision. Fix: persist `zoneId` on the entry and require either whole-field coverage or matching zone scope before the gate/alert consumes it.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.

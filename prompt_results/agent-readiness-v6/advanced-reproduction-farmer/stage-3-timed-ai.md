# Stage 3 — Timed AI

Night resolver: `advanceReproductionNight`. Evidence class: **source-verified**
only.

## Verdict

**Partially functional.**

- The Night pass reads each incomplete protocol, compares the absolute ordinal of
  `aiDay`/`aiYearIndex` (not "next Night"), derives the weather for the AI day,
  computes `syncProtocolConception(...).probability × protocol.efficacy`, draws
  `uniform(seed, 'breeding.conception', aiDay, rngPhaseCoordinate(year,'night','sync_ai',herdId), 0)`,
  marks the protocol `completed` once, and sets `breeding.status='bred'` only
  when the herd is still open.
- **Defect:** the resolver passes no `insemination` (`advanceReproductionNight(next, clock, seed)`
  from `labor-system.ts:564`), so `semenSku` is always `standard`,
  `sireId` is always `''`, `nitrogenTankLevelPct` is 100, no semen fee is
  charged, and `herd.breedingInputs` is never set. `syncProtocolSireSelection`
  is effectively inert for timed AI, and the schema-advertised `semen_sku` is
  silently ignored (AR-02).

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed — resolver wired | Pass | `labor-system.ts#runNightDomainPasses` calls `advanceReproductionNight(next, clock, seed)`; both owner-only and hired paths run it | source-verified |
| Executed — due accounting | Pass | `now = monthDayToOrdinal(nowDate, clock.yearIndex)`; `due = ordinal(aiDate, protocol.aiYearIndex)`; `if (now < due) continue` | source-verified |
| Executed — weather & probability | Pass | `weatherForRunDay({seed, yearIndex: aiYearIndex, day: aiDay})` → `tMaxC` → `conceptionProbability` via `syncProtocolConception` | source-verified |
| Executed — included factors | Pass | `SEMEN_CONCEPTION.standard 0.68 × HEAT_DETECTION.synchronized 1.05 × tank 1 × heatFertilityFactor(tMaxC)`; then `× efficacy` | source-verified |
| Executed — seeded outcome | Pass | `uniform(seed,'breeding.conception', protocol.aiDay, phase, 0) < chance * efficacy` | source-verified |
| Executed — one-time completion | Pass | record gets `completed:true, succeeded`; `if (protocol.completed) continue` next pass | source-verified |
| Effective — breeding mutation | Pass | only if `succeeded && stillOpen` sets `breeding:{status:'bred', daysBred:0, species}`; natural service not overwritten | source-verified |
| Effective — sire/semen/nitrogen | **Fail** | resolver passes `args:{}` and no `insemination`; `syncProtocolSireSelection` defaults to `sireId:''`, `semenSku:'standard'`; no `SEMEN_FEES_CENTS` posting; `breedingInputs` unset | source-verified |
| Observable — outcome | Partial | record `succeeded` visible via status; no failure alert/notice | source-verified |

## Complete trace

| Element | Detail |
|---|---|
| Public tools | none direct (Night system); outcome via `get_advanced_reproduction_status` |
| Schema | n/a |
| Registration/availability | `createStandardSystems` → `createLaborSystem` (night) |
| Handler | n/a |
| Engine | `engine/advanced-reproduction.ts#advanceReproductionNight`; `livestock-genetics.ts#syncProtocolConception`, `#syncProtocolSireSelection`; `livestock-ration.ts#conceptionProbability`; `core/rng.ts#uniform`, `#RNG_STREAMS` |
| Night caller | `labor-system.ts#runNightDomainPasses` (line 564) |
| Persisted state | `protocol.completed/succeeded`; `herd.breeding` |
| Observation/alert | `advancedReproductionAlerts`; status tool |
| Ledger/NAV | no ledger posting at resolution (no semen fee) |
| Source symbols | `advanceReproductionNight`, `SYNC_PROTOCOLS`, `syncProtocolConception`, `syncProtocolSireSelection`, `conceptionProbability`, `SEMEN_CONCEPTION`, `HEAT_DETECTION` |

## Notes

- Resolution happens in the labor Night pass after the livestock system in the
  canonical order, so an AI booked for day D sets `breeding` at the end of Night
  D and the first gestation increment is Night D+1. This is one day of latency,
  not a double birth.
- `syncProtocolSireSelection` accepts `sireId`/`siren_id` aliases but no live
  timed-AI caller supplies them; its only caller is `syncProtocolConception`,
  which `advanceReproductionNight` invokes with empty inputs.


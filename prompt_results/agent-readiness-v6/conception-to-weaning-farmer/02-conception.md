# Stage 2 — Conception

Public tools: `manage_livestock action=breed {method:natural|ai, semenSku,
heatDetection, nitrogenTankLevelPct, sireId, technicianId, gestationDays?}`;
`schedule_sync_protocol {ovsynch|presynch|co_synch}`.

## Evidence matrix

| Gate | Tool / schema | Registration & availability | Handler → engine | Night caller | Persisted state | Observation | Ledger/NAV | Symbols | Class / verdict |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `breedLivestock` (`registry-livestock-husbandry.ts:230-660` region; dispatch `:1565` area) | livestock-gated; species must breed via gestation (layers/broilers refused `:230-239`) | readiness via `breedingReady` + `BREEDING_WINDOWS` floors (cow 450d/2.5, ewe 240/2.5, doe 240/2.5, sow 240/2.5) using persisted age-proxy (`daysSinceBirth ?? minAge`) and condition (`:315-367`) → `BREEDING_NOT_READY` | rebreeding gates: voluntary-wait (`REBREEDING_TOO_SOON:266-286`), sow farrowing interval (`:290-314`) | `breedingInputs` (sire/technician/tank), sire birth weight from catalog EPD or published default — **caller `gestationDays`/`sireBirthWeightKg` ignored + echoed** (`:240-247`) | specific codes | AI fee by semen SKU posted veterinary→cash, cash re-derived from ledger (`:436-463`); failed AI spends fee, herd stays open, tank −5 (`:490-512`); natural failure no fee (`:536-549`) | `engine/livestock-ration.ts#conceptionProbability:547`; `engine/livestock-breeding.ts#BREEDING_WINDOWS:42-47` | SV — pass |
| Executed | conception is seeded both methods: AI draw on `ai_conception` coordinate vs `conceptionProbability(semen, heat, tank, tMaxC)` (`:464-483`); natural draw on `natural_conception` vs standard/none/100 (`:518-549`) | — | success sets `breeding{bred,0,species}` + forecast parturition row (`:551-565`, `forecastOnly:true`) + dystocia advisory `dystociaRisk(...)` (`:566-575`) | Night gestation Stage 3 | — | `CONCEPTION_FAILED` non-destructive (AI path persists tank/ledger only) | SV — pass |
| Exposed | `schedule_sync_protocol` (`advanced-reproduction.ts:48-67,158-180`): ovsynch 10d/32,000c/×1.05, presynch 14d/26,000c/×1.0, co_synch 7d/38,000c/×1.1 | livestock-only tool (`registry.ts:733`) | `scheduleSyncProtocol` requires breedable cow/ewe, ready, no unfinished protocol (`PRECONDITION_FAILED`), cap check; paid via `pay()` veterinary/cash (`:137-155`) | `advanceReproductionNight` resolves **at/after** AI day (7–14d later, not next Night), only if still open — natural service meanwhile not overwritten (lat + code `advanced-reproduction.ts` Night fn) | protocol record on herd seam | `advancedReproductionAlerts` pending AI | cost posts once at scheduling | SV — pass |

## Trace

Caller-lever audit (prompt §3.2): `gestationDays` and sire weight are
explicitly ignored with disclosure; species tag mismatch refused
(`:252-258`); operator skill for assist comes from assigned worker, not
caller (Stage 4). Tank level is caller-arguable within 0–100 clamp but is
persisted and debited 5/service — a caller claiming a full tank each time
can only re-claim the published clamp, and AI probability is seeded by
day+herd coordinate regardless (`:464-475`), so retries within a day do not
re-roll (same coordinate). Interaction AI-vs-natural on same herd: already-
`bred` refused (`:259-265`).

**Stage verdict: Fully functional (source-verified).** Runtime not re-probed.

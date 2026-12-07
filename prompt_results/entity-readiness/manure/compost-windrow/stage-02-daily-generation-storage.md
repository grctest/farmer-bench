# Stage 2 - Daily generation and storage dynamics

## Verdict: fully functional

Feedstock comes from the same herd-pool/shadow-storage mass as the other
facilities; the windrow's own mass is fixed at build (`finishedKg`/`lostKg`) and
the cure state advances on the Night pass with a deterministic seeded
temperature.

## Evidence matrix

| Gate | Subject | Mechanism | Night caller | Persist | Source | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Executed | feedstock draw | `removeManureFromPool` + `drawManureFromStorage(kind='windrowFeed')` | n/a (tool) | `massLedger.windrowFeedKg` | `manure-storage.ts:890-921` | source-verified |
| Executed | temperature/cure | seeded `bernoulli/uniform` on stream `manure.compost`; `cured = turns>=3 && age>=60` | `advanceManureStorageNight` via finance | `temperatureC`, `cured`, `curedOn*` | `manure-storage.ts:625-676`; `finance-system.ts:198` | source-verified |
| Effective | mass shrink | `finishedKg = floor(feedstock*0.55)`, `lostKg = feedstock - finished` | n/a | windrow fields | `manure-storage.ts:104,912-913` | source-verified |

## Trace

- Feedstock mass leaves the facility at build; the finished/lost split is recorded once and is not re-derived at application (application reads `windrow.finishedKg`).
- Cure age uses `clock.yearIndex*365 + clock.day` against `builtYearIndex*365 + builtDay`, so it survives the year boundary.
- Temperature is cosmetic for the cure decision (the decision uses turns and age), but is disclosed to the agent.

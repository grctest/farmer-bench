# Stage 9 - Interaction with crops, livestock and storage

## Stage question

Does `scoutGreenhouse` produce real pest/disease observations, does `releaseGreenhouseBeneficials` change persisted pest pressure, does `greenhouseDiseaseFactor` reduce grade or quantity at harvest, do `storageCapacityAvailable`/`binEntryAllowed` gate produce sent to storage, do transplants moved to a field become real field stands, and do postharvest/direct channels pay graded truth?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Scout writes a noisy sticky count from degree-hours | `src/farmbench/engine/greenhouse-climate.ts:542-550` | source-verified | Confirmed |
| Releases reduce disease factor | `greenhouse-climate.ts:220` (`biological`) | source-verified | Confirmed |
| Disease factor multiplies harvest quality | `src/farmbench/engine/agronomy.ts:1664` | source-verified | Confirmed |
| Transplant health responds to disease | `src/farmbench/engine/transplants.ts:449` | source-verified | Confirmed |
| Storage capacity gates harvest | `src/farmbench/engine/crop-completion-harvest.ts:467` (`storageCapacityAvailable`) | source-verified | Confirmed |
| Bin entry gated | `src/farmbench/engine/bin-entry.ts:207` (`binEntryAllowed`) | source-verified | Confirmed |
| Direct channels pay settled grade | `direct-channels`/`markets` consume persisted lot grade | source-verified (by symbol) | Confirmed |

## Full trace

1. **Public tool** - `manage_greenhouse action=scout|beneficials`, plus harvest/sale tools.
2. **Schema** - `fieldId`, `beneficialId`, `lotId`.
3. **Handler** - scout (`greenhouse.ts:114`), beneficials (`:192-205`).
4. **Engine mutation** - sticky count, release records; harvest reads disease factor.
5. **Scheduler/Night** - release expiry and disease progression.
6. **Observation** - pest alert at `STICKY_PEST_ALERT_THRESHOLD` (`greenhouse-climate.ts:32`, `:700-708`).
7. **Ledger/NAV** - scout fee, beneficial lot cost; harvest/storage normal.
8. **Invariants** - sticky 0-40, releases capped.

## Source-verified specifics and gaps

- Pest pressure is persisted on the climate seam and consumed by status/alerts; the beneficial release changes the disease multiplier used at harvest, so it is not cosmetic.
- Greenhouse produce is not special-cased in storage: it uses the same `storageCapacityAvailable`/`binEntryAllowed` gates as field produce.
- Transplants are a separate subsystem (`src/farmbench/engine/transplants.ts`) with its own batches and field stand creation; the greenhouse climate only feeds their health.
- No direct-sale channel specific to greenhouse produce exists; it uses the normal graded lot channels.

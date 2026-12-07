# Stage 5 - Operation and capacity

## Stage question

Do bench space, transplant numbers, energy, water and labour set throughput; do scouting and beneficial releases bind work orders or owner hours and remain idempotent; does each night advance every active crop without duplicating growth; are energy and water debited through the ledger and `waterSystemStatus`; and does a rejected action roll back?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Scout has a 3-day cooldown | `src/farmbench/engine/greenhouse-climate.ts:535-541` (`PREREQUISITE`) | source-verified | Confirmed |
| Beneficial release capped per field | `src/farmbench/engine/greenhouse-climate.ts:577-583`; `MAX_BENEFICIAL_RELEASES_PER_FIELD` from `engine/beneficials.ts` | source-verified | Confirmed |
| Duplicate release same day refused | `src/farmbench/tools/registry/greenhouse.ts:169-180` (`DUPLICATE_RELEASE`) | source-verified | Confirmed |
| Releases are dated and expire | `src/farmbench/engine/greenhouse-climate.ts:498-516` (`GREENHOUSE_BENEFICIAL_PERSISTENCE_DAYS = 28`) | source-verified | Confirmed |
| Energy posted per seam-night | `src/farmbench/engine/greenhouse-climate.ts:454-462` | source-verified | Confirmed |
| No greenhouse water debit | `advanceGreenhouseNight` posts only energy; no water caller | source-verified | **GH-H1** |
| `waterSystemStatus` has no greenhouse input | `src/farmbench/engine/water-operations.ts:247-296` (herd water only) | source-verified | **GH-H1** |
| Scouting/releases consume no labour | registry handlers call no worker/owner-hours seam | source-verified | **GH-M3** |
| No bench/transplant capacity in the seam | no capacity counter in `greenhouseClimate` | source-verified | **GH-M4** |
| Rejections are non-destructive | each handler returns `{ state, code }` without mutation | source-verified | Confirmed |

## Full trace

1. **Public tool** - `manage_greenhouse` actions `scout`, `beneficials`, `climate`, `service`.
2. **Schema** - `fieldId`, `beneficialId`, optional `lotId`.
3. **Handler** - `scoutGreenhouse` (`greenhouse.ts:114`), `releaseBeneficials` + `releaseGreenhouseBeneficials` (`:192-205`), `serviceGreenhouseClimate` (`:76`).
4. **Engine mutation** - sticky count, release records, fault clear, service stamp.
5. **Scheduler/Night** - `advanceGreenhouseNight` ages releases, accumulates degree-hours, charges energy.
6. **Observation** - status + alerts.
7. **Ledger/NAV** - scout fee and service fee; no water line.
8. **Invariants** - release count equals record count; sticky <= 40.

## Source-verified specifics and gaps

- Idempotency holds through the cooldown/duplicate gates and the record cap.
- **GH-H1**: the climate loop never draws water. A greenhouse crop can still be watered only through the generic `irrigate_field` path (which needs a water right and posts electricity, `water-rights.ts#applyIrrigateCompletion`), so "greenhouse irrigation" is not a greenhouse mechanic. This is the largest prompt-versus-source gap.
- **GH-M3**: no owner hours or work order are consumed by scouting or releases.
- **GH-M4**: the seam has no bench/transplant capacity; transplant capacity lives in `src/farmbench/engine/transplants.ts`.

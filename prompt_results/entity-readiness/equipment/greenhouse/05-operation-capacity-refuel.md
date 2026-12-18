# Stage 5: Operation and capacity

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `scout` and `beneficials` actions on `manage_greenhouse` |
| Reachable | PASS | seam + crop + cooldown/species/cap gates |
| Executed | PASS | scouting writes sticky count; releases persist on field and seam |
| Effective | PARTIAL | sticky count and beneficial suppression are real, but scouting/beneficial work is cash-only with no owner-hour/work-order binding |
| Observable and recoverable | PASS | `PREREQUISITE` (scout cooldown), `DUPLICATE_RELEASE`, `RECORD_CAP_EXCEEDED`, alerts |
| Settled and durable | PASS | one ledger posting per action; release cap counts active records only |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Complete trace

- **Scouting.** `scoutGreenhouse` requires the seam and `sinceScout >= 3` absolute days (else `PREREQUISITE`); draws a seeded `imagery`-stream noise value and a sticky count `min(40, floor(noise * 40 * (0.5 + degreeHours/600)))`; charges `GREENHOUSE_SCOUT_COST_CENTS = 1_000` through `chargeGreenhouseEnergy` (`utilities`/`cash`); stamps `lastScoutYearIndex/lastScoutDay`. A count ≥ `STICKY_PEST_ALERT_THRESHOLD (20)` raises a beneficial-release alert.
- **Beneficial release.** `greenhouse.ts#beneficials` validates crop/species/duplicate/cap/cash before `releaseBeneficials` (`beneficials.ts`) posts `crop_protection`/`cash` (`acres × costCentsPerAcre`, 1,800–2,600c/acre) and optionally consumes a persisted `beneficial:<id>` lot; then `releaseGreenhouseBeneficials` appends a dated 28-day seam record and updates `beneficialReleases`. `beneficialFieldFactor`/`cropRelevantBeneficialSuppression` feed `agronomy.ts#fieldPestQuality`.
- **Night advance.** `advanceGreenhouseNight` advances *every* field with a seam in one pass (no duplicate growth): one humidity/fault/energy write per field; protected structures without a seam get the flat `advanceProtectedNight` energy instead (`climateFieldIds` de-dup).
- **Energy/water.** Energy debits through `postLedgerEntry`; greenhouse irrigation is field irrigation governed by water rights and `waterSystemStatus` (stock water), not by a separate seam water meter. The seam itself consumes no water.
- **Capacity.** `MAX_PROTECTED_STRUCTURES = 20`, `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6`, `MAX_STICKY_COUNT = 40`; `raiseTransplants` caps cells and batches. A rejected action returns the original `state` unchanged (`{ state, code, ... }` branches).
- **Idempotency.** Releasing the same species twice in a day is refused; a second `scout` inside 3 days is refused; a repeated release at cap is refused without charge.

## Entity-specific checks

- Each night advances every active crop seam without duplicating growth. **PASS (source).**
- A rejected action rolls back (handlers return the incoming `state`). **PASS (source).**
- Scouting and beneficial releases bind work orders or owner hours. **NOT MET** — both are direct synchronous cash debits: `scoutGreenhouse` books 1,000c to `utilities`, `releaseBeneficials` books to `crop_protection`; neither consumes owner hours nor creates a scheduler work order. Throughput is therefore not gated by labour capacity (see `GH-GREENHOUSE-LABOUR`).

## Findings

- **GH-GREENHOUSE-LABOUR (Medium):** the advertised labour/capacity governor for greenhouse IPM is absent. Fix options: introduce `GREENHOUSE_SCOUT_OWNER_HOURS`/release hours charged through the shared owner-hour cap, or route both through `start_work_order`/`activate_work_order` with an actionable queue path.

Back to the [pack index](README.md).

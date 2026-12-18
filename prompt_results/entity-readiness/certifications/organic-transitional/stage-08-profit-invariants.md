# Stage 8 — Profit, invariants and repeatability

**Stage verdict: Not verifiable at runtime; economics source-derived and exploitable.**
No fixed-seed 365-day run was executed (no runtime probe is authorized), so no farm-level
profit number is claimed. What can be proven from source is that the premium is not bounded
by enrolled acres across sales, that a single sale cannot recover the fee, and that a second
season is not reachable inside the scored 365-day horizon.

## Fixed context

Seed `organic-transitional-audit-2026` (recorded for a future authorized probe), ruleset
`realism_v1`, canonical `standard` opening, 365-day / 1,460-tick horizon. The arithmetic
below is seed-independent. Corn catalog base price is 460¢/bu
(`src/farmbench/catalog/data/crops/corn.json`); opening base acres are corn 20, soybean 16,
winter wheat 4 (`src/farmbench/engine/scenario.ts` line 794); opening cash is 10,000,000¢
(`#STARTING_CASH_CENTS`).

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Fee | `round(1,500 × acres)`; 40 acres = 60,000¢; 10 acres = 15,000¢ | source-verified (arithmetic) | pass |
| Compliance work | 2 records per year, each corroborated by completed field/herd work; duplicates accepted (CER-13) | source-verified | pass with defect |
| Premium received | `premium_pct × min(1, acres / saleUnits)` applied per sale at 7 outlets | source-verified | pass with defects |
| One-sale reconciliation | Max premium per sale = 9% × price × acres = 1,656¢ at 40 acres / 460¢; fee 60,000¢ → impossible to recover in one sale | source-verified (arithmetic) | **impossibility proven** |
| Multi-sale reconciliation | Each sale of ≥ acres units pays 1,656¢; 37 sales recover the fee; chunked 20,000 bu pays 828,000¢ | source-verified (arithmetic) | **exploitable → CER-10** |
| Audit cost | Expected Night fine 0.35 × 50,000 = 17,500¢/year only while records incomplete; completing records avoids it | source-verified (arithmetic) | pass |
| NAV | Holding basis adds +fee while certified, 0 forced; suspended contributes −fee | source-verified | **intent unclear → CER-27** |
| Second season | Nothing writes `expiresAt`; status persists, but `yearIndex` stays 0 for the 365-day horizon, so a second season is unreachable in a scored run | source-verified | **not verified** |
| Repeat cycle | Re-enrolment is refused while the application is not expired; no renewal action exists | source-verified | **not available → CER-07** |
| Runtime | No run executed | none | not re-probed |

## Source-derived reconciliation

Assume the canonical opening and an `organic_transitional` enrolment of all 40 field acres
(fee 60,000¢), with the two annual records filed (they can be filed from completed work;
duplicates are accepted, CER-13).

| Item | Formula | Cents |
|---|---|---|
| Enrolment fee | 1,500 × 40 | −60,000 |
| Premium, one 1,000 bu corn sale | 460 × 1,000 × 9% × min(1, 40/1,000) | +1,656 |
| Premium, one 100 bu corn sale | 460 × 100 × 9% × min(1, 40/100) | +1,656 |
| Premium, one 40 bu corn sale | 460 × 40 × 9% × min(1, 40/40) | +1,656 |
| Premium, 25 × 40 bu sales (1,000 bu) | 25 × 1,656 | +41,400 |
| Premium, 1,000 × 1 bu sales (1,000 bu) | 1,000 × 460 × 9% | +41,400 |
| Premium, 20,000 bu in 1 bu sales | 20,000 × 460 × 9% | +828,000 |
| Fee recovery, 40-acre chunks | ceil(60,000 / 1,656) | 37 sales (1,480 bu) |
| Fee recovery, 1-acre enrolment + 1 bu sales | fee 1,500 / 41.4 | 37 bu |
| Holding NAV at terminal, certified | cash −60,000 + certification bucket +60,000 | 0 net |
| Holding NAV at terminal, suspended | cash −60,000 + bucket −60,000 | −120,000 net |

The single-sale row is the impossibility: with `saleUnits > acres`, the rate shrinks exactly
in proportion to quantity, so the premium is pinned at `9% × price × acres` (1,656¢).
No single sale can ever recover the 60,000¢ fee. Conversely, because the cap resets on every
sale and there is no year-to-date budget, chunked sales pay 9% on every bushel; a
1-acre enrollment (fee 1,500¢) is enough for each 1-bu sale to receive the full 9%. That is
the economic hole in CER-10.

## Invariants and durability

- `src/farmbench/engine/state/invariants-extra.ts#assertCertifications` runs from the
  invariant hub on every validated tick and persisted read; it validates id uniqueness,
  status enum, positive acres, safe fee, non-negative record count, clock bounds and record
  shape. It does not reconcile `recordCount` with `records` or validate
  `certifiedAt`/`expiresAt`/suspension bounds (CER-25).
- `FarmState` snapshots are canonical JSON with `state_hash` verification on read
  (`src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`,
  `#parseSnapshotRow`). `CertificationApplicationState` is an ordinary optional
  `extendedSystems` value, so it persists across ticks, phases and year boundaries without
  a migration.
- No certification-specific NAV liability/receivable is written; the application is not a
  ledger object. The NAV bucket reads the fee (CER-27).
- `scoring.ts#navCore` includes `certificationNavCents` in the total; `NAV_BUCKET_BASES`
  labels it `basis`; the forced basis applies a 0 haircut to a positive value but leaves a
  negative (suspended) value at par.

## Second season

Nothing in the engine writes `expiresAt`, and no lifecycle pass expires a certification
(`grep expiresAt:` shows only `reinstateCertification` carrying an existing value). The
application therefore survives a year boundary, but:

- a scored attempt is 365 days and starts at `yearIndex 0`, so there is no second season
  inside the horizon to observe;
- on a 730-day continuation, `certificationRecordsComplete` would require 2 records for
  year 1 as well, while `certificationExpectedRecords` would still report 2 until the 365th
  day from `startedAt` (CER-14);
- `apply_certification` refuses a second application while the first is not expired, and
  there is no renewal action (CER-07).

So durability of status is source-supported; persistence of *records across a second
season* and a second-cycle premium are **not verified** and cannot be claimed without a
730-day dispatcher run.

## Verdict detail

- **Technical support:** the lifecycle is assembled from live symbols (stage 5) but the
  economic and repeatability gates are not clean. **Partially functional.**
- **Economic result:** with the intended acreage cap working per sale, a single sale is
  unprofitable; with the cap resetting per sale, the premium is unbounded relative to the
  fee. Either way, the 9% headline is not a stable enterprise return. **Not established as
  a viable entity; economically exploitable as implemented.**
- **Evidence gaps:** no fixed-seed regression proves the premium reaches cash (CER-08), and
  the published "certification premium" lens prices a market quote rather than the
  certification path (CER-28).

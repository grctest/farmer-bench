# Stage 13 — Profit, invariants and repeatability

**Result: not verifiable** (no fixed-seed dispatcher probe; no test run per operator
prohibition). Technical support and economic viability are reported separately.

## Evidence matrix

| Claim | Exact source symbol / file | Class |
|---|---|---|
| Service credit has cash + NAV producer and one posting per field-year | `src/farmbench/engine/crop-operations.ts#applyCoverTermination`; `src/farmbench/engine/scoring.ts#soilServiceCreditCents`, `#scoreFarmRun` | source-verified |
| N / rotation effects persisted for the following crop | `src/farmbench/engine/crop-operations.ts#applyCoverTermination`; `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`, `#rotationWeedPressure` | source-verified |
| Invariants survive a tick / year boundary | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/tick.ts#runTick` | source-verified |
| No fixed-seed 365-day cover-mix run executed | persona record in `README.md`; `verification.md` | source-verified (absence of probe) |
| Reference/lens artifacts are committed evidence, not current runtime proof | `CHANGELOG.md` / `docs/reference/*` | committed-artifact |

## Technical support (source-only)

A single cover-mix year *can* be expressed in source: `plant_field(cover_mix)` or
`plant_intercrop(cover_mix)` → stand/graze → `terminate_crop`/`terminate_intercrop`
→ one service posting → N/quality/weed effects on the follower. The whole-field
path is internally coherent and idempotent; the interseed and zoned paths have the
gaps documented in CM-02/CM-09. Guard paths (wet/frozen field, insufficient cash,
underage termination, no herd, no grain lot, null-price sale) are present as
source-level refusals.

## Economic viability (not established)

- No buyer sale exists on the sanctioned path; the 5,000¢/ac service credit is a
  book credit (cash + `other_income`, surfaced in scoring as `serviceCreditCents`).
- The 38 lb/ac N, +2% rotation quality and −0.05 weed pressure are real state
  effects but are not converted to a measured following-crop profit figure by any
  fixed-seed cover-mix replay in this audit.
- Generic reference profitability (seed 1 or any lens baseline) does **not** prove
  this entity's profitability, and the prior audit's verdict did not replay a
  cover-mix season either (historical).
- The discovered forage cash-mint (CM-01) means any naive "profit" observed through
  `sell_forage` would be an exploit, not cover-mix economics.

## Repeatability

Rotation interval 0 and the biomass-scaled N are source-durable; a second cycle
would re-enter the same field history. Because CM-04 keys the +2%/−0.05 on the
crop-id flag rather than biomass, "attributable across two seasons" is not
established from source. No second-season runtime evidence exists.

## Guard paths examined at source level

| Guard | Outcome | Class |
|---|---|---|
| Failed establishment / late termination | whole-field N reduced by `biomassFraction`; flat service credit still posted on completion | source-verified |
| Attempted sale of a `cover_crop` lot via grain outlet | `harvestToInventory` throws `UNSELLABLE_CROP`; `settledLotPriceCents` refuses null price | source-verified |
| Attempted sale via `sell_forage` of a cover-mix bale | **cash posted** (CM-01) | source-verified |
| Duplicate termination / replay | field-year watermark + unique memo dedupe | source-verified |

No runtime probe was performed, so this stage must not be read as confirming a
365-day run reaches terminal state without harness faults.

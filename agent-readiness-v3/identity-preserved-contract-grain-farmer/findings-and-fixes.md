# Consolidated findings and fixes (v3 re-analysis)

Actionable index across the seven stage documents. **Probe** = reproduced with a live dispatcher probe on seed `1` (files `/tmp/opencode/probe-identity-p*.ts`); **code-read** = confirmed by direct source inspection. All line numbers are from the current tree. Each v2 finding (`v2 F-01`-`v2 F-18`) is mapped to its current v3 ID and status.

## Bottom line

Seventeen of the eighteen v2 findings are FIXED and probe/code verified. The single still-open v2 finding is F-10 (no closed, profitable contract year). Three NEW Medium residuals remain: two gates that can pass by default (isolation, cleanout) and specialty-contract terms/deadlines that are opaque to observation. No run-killing crash or money-minting defect remains on this tree.

## Critical

### F-01 - `manage_sprayer clean` no longer kills the run (FIXED, probe) - v2 F-01

- **Where:** `src/farmbench/engine/sprayer-hygiene.ts:277-319` (`cleanSprayer`, rest-destructure at `:295-306`); dispatcher post-call `snapshot()` in `src/farmbench/runner/dispatcher.ts`.
- **Evidence:** probe P2-A: `status` OK, `register utility_tractor_75` OK, `clean` OK (4000c), then `get_observation` OK. The old `residueProductId: undefined` writes are gone.
- **Status:** FIXED.

### F-02 - IP premium reaches cash (FIXED, probe) - v2 F-02

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts:809-820, 1051-1085`; `src/farmbench/engine/specialty-contracts.ts:171-191`.
- **Evidence:** probe P3 in-spec malting lot: `payableCents` posted, cash delta +750,000c (600c settled + 150c premium x 1000 bu).
- **Status:** FIXED.

### F-03 - Malting pass/fail pays different cash (FIXED, probe) - v2 F-03

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts:824-947`; `src/farmbench/engine/specialty-contracts.ts:311-333`; constants `src/farmbench/engine/market-sale-paths.ts:175-176`.
- **Evidence:** probe P3 protein 11 => 750,000c, `grade:'malting'`; probe P4-A protein 14 => 560,000c, `grade:'feed'`, `maltingSpecsMet:false`.
- **Status:** FIXED.

### F-04 - Elevator malting premium paid; drying not double-charged (FIXED, code-read) - v2 F-04

- **Where:** `src/farmbench/tools/registry/logistics.ts:640-644, 744-814` (premium folded into per-unit price before `sellSpotLot`).
- **Status:** FIXED (unchanged since v2; verified by source).

### F-05 - Duplicate-notice crash fixed (FIXED, code-read) - v2 F-05

- **Where:** `src/farmbench/core/ids.ts#uniqueNoticeId` suffixes repeated notice bases.
- **Status:** FIXED (unchanged since v2).

## High

### F-06 - Specialty contracts can be signed and filed (FIXED, probe) - v2 F-06

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts:45-90, 285-345` (`sign_specialty_contract`), `:349-410` (`file_specialty_document`), `:659-682` (settlement enforces documents and one-settle-per-lot).
- **Evidence:** probe P1 signed `SPEC-0-1-malting_barley-1` and filed all five rows; missing documents would return `MISSING_DOCUMENT`.
- **Status:** FIXED.

### F-07 - Identity gates are state-derived and fines are real (FIXED, probe) - v2 F-07

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts:201-277` (`deriveIdentityRecord`), `:414-479` (`sample_lot`), `:699-714, 798-808` (persisted gates override caller data); `src/farmbench/engine/specialty-contracts.ts:580-638` (`specialtyIdentityGates`, `specialtyIdentityFailures`), `:396-423` (`postStewardshipFine`).
- **Evidence:** probe P3 good lot all gates true; saved-seed lot failed `offType`/`audit` and was refused with a 50,000c fine; probe P5 planting saved seed returned `LICENSE_REQUIRED` and -50,000c cash.
- **Status:** FIXED (core). Residuals N-01/N-02 below cover gate-evidence quality.

### F-08 - `specialty_sale` lever gated on real grain lots (FIXED, probe) - v2 F-08

- **Where:** `src/farmbench/engine/profit-opportunities.ts:41-45, 304-313`.
- **Evidence:** probe P4-B: lever present with a plain `L-*` barley lot.
- **Status:** FIXED.

### F-09 - Malting N guidance and derived germination (FIXED, probe) - v2 F-09

- **Where:** `src/farmbench/tools/registry/observability.ts:1111-1177` (`get_malting_n_guidance`); `src/farmbench/engine/crop-completion.ts:208-226` (`resolvedSeedGerminationPct`), `:817-844`; `src/farmbench/engine/crop-nutrients.ts:103-121`.
- **Evidence:** probe P1 returned rate band and response surface; germination derives from seed lot, with 96 only as the no-data fallback.
- **Status:** FIXED. MRTN bands remain corn/soybean-only (external calibration), but barley has a dedicated tool.

### F-10 - No closed profitable contract year (still-open, code-read + probe) - v2 F-10

- **Where:** `src/farmbench/runner/lifecycle-drivers.ts:137, 265, 663-667` (thin `get_field_status` driver, ratio floor 0.3); `docs/reference/scripted-year-baseline.json:9-44` (seed 1 -5,634,594c); `scripts/check-reference-year.ts:40-49` (no profitability floor).
- **Evidence:** `runLifecycleDriver('malting_contract_year','1',365)` => NAV 21,178,013 vs opening 26,586,000 (-5,408,987c), 1,460 ticks, no specialty contract signed.
- **Fix:** implement the real public-tool malting loop in the driver (stage 7 fix 1), add a profit floor to `check-reference-year.ts` and raise the driver ratio above 1.0 (stage 7 fix 2). External fixed-cost/yield calibration remains out of scope per `lat.md/agent-readiness#Agent readiness audits`.
- **Status:** still-open.

### F-11 - Harvest quality/grade reaches sale cash (FIXED, probe/code-read) - v2 F-11

- **Where:** `src/farmbench/engine/market-sale-paths.ts:96-172` (`settledLotPriceCents`); `src/farmbench/engine/crop-completion.ts:806-844, 963`.
- **Status:** FIXED.

## Medium

### F-12 - Forward-contract deadlines observable (FIXED, code-read) - v2 F-12

- **Where:** `src/farmbench/engine/observe.ts:1639-1652` emits `contract_delivery`/`contract_payment` from `state.market.contracts`.
- **Status:** FIXED for forward contracts; specialty contracts see N-03.

### F-13 - Specialty profit lever exists (FIXED, probe) - v2 F-13

- **Where:** `src/farmbench/engine/profit-opportunities.ts:41-45`; gating fixed under F-08.
- **Status:** FIXED.

### F-14 - Delivery-window misses enforced on specialty slots (FIXED, probe) - v2 F-14

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts:585-606, 999-1043` (creates `kind:'delivery'` item); `src/farmbench/engine/market-system.ts:537-575` (`applyDeliveryWindowMisses`).
- **Evidence:** probe P4-D: standing 70 -> 64, `DELIVERY_WINDOW_MISSED` notice, booking removed.
- **Status:** FIXED. Signing itself still does not schedule a delivery (N-03).

### F-15 - Saved-seed licence default and fine (FIXED, probe) - v2 F-15

- **Where:** `src/farmbench/engine/input-market.ts:422-476` (saved defaults `traitLicensed:false` at `:457`); `src/farmbench/tools/registry/inputs.ts:326-359` (`relicense_seed`); fine wiring in F-07.
- **Status:** FIXED.

### F-16 - Specialty rejections carry recovery guidance (FIXED, probe) - v2 F-16

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts:864-886` (`MALTING_SPEC_REQUIRED` with `specBand` + `enablingTool`), `:306, 368, 380, 572, 601, 655, 883` (other `enablingTool` hints).
- **Status:** FIXED.

### F-17 - Approved-SKU gate (FIXED, probe/code-read) - v2 F-17

- **Where:** `src/farmbench/engine/specialty-contracts.ts:349-359, 384-394`; `src/farmbench/tools/registry-work-order-activation.ts:352-358`; derived at settlement in `markets-specialty.ts:592-595`.
- **Status:** FIXED.

### F-18 - Refuge args and check wired (FIXED, probe/code-read) - v2 F-18

- **Where:** `src/farmbench/engine/input-market.ts:288-305, 783-789`; `src/farmbench/engine/specialty-contracts.ts:224-242`.
- **Status:** FIXED. Refuge gate waived when no record exists - see N-02-adjacent note in stage 3.

## NEW findings

### N-01 - Isolation gate passes by construction (NEW, Medium)

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts:241-242` (`isolationDistanceM = field?.specialtyIdentity?.isolationDistanceM ?? IP_ISOLATION_REQUIRED_M`); `src/farmbench/engine/specialty-contracts.ts:103-117, 596-603` (`isolationDistanceMet`, requirement 50 m). No tool writes `isolationDistanceM` to a field (grep-verified).
- **Symptom:** probe P2-B/P3: `isolationDistanceM:50, isolationRequiredM:50, isolation:true` with no recorded isolation action.
- **Fix:** add `record_isolation {fieldId,distanceM,neighbouringCrop}` writing `field.specialtyIdentity.isolationDistanceM`; drop the default in `deriveIdentityRecord` so a missing record fails the gate.

### N-02 - Cleanout gate can pass vacuously at 0/0 (NEW, Medium)

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts:211-262` (`deriveIdentityRecord` cleanout hours), `src/farmbench/engine/sprayer-hygiene.ts:277-319` (`cleanSprayer` records `lastCleanoutDay`); `src/farmbench/engine/specialty-contracts.ts:92-101` (`cleanoutComplete`).
- **Symptom:** probe P2-B/P3: `cleanoutHoursLogged:0, cleanoutHoursRequired:0, cleanout:true` for a lot without machine-linked work orders; `cleanout_log` paperwork alone books no cleanout hours.
- **Fix:** require cleanout evidence tied to the lot's plant/harvest machines and prepped bins at `sample_lot`; fail the gate when logged is 0 and required is positive; replace the 0/0 vacuous pass with an explicit no-evidence state.

### N-03 - Specialty contract terms and deadlines opaque (NEW, Medium)

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts:45-56` (`SignedSpecialtyContract` has no delivery day, tolerance, refuge, cleanout or premium fields); `src/farmbench/engine/observe.ts:1639-1652` (deadlines read only `state.market.contracts`); arbitrary `deliverySlot` string accepted at `:323-327`.
- **Symptom:** a signed specialty contract's delivery slot/premium/tolerance are narrative strings; no dated delivery item or observation deadline exists until `reserveSlot` is called at settlement.
- **Fix:** extend the contract record with quantified terms and a delivery day; create a `kind:'delivery'` item at signing; include specialty contracts in `buildObservation` deadline scan; validate `deliverySlot`.

## What is confirmed working (do not break)

- All named tools are registered and reachable on seed 1: `get_profit_levers`, `get_specialty_terms`, `get_crop_guide`, `get_malting_n_guidance`, `get_contractor_rate`, `get_contractor_market`, `sign_specialty_contract`, `file_specialty_document`, `sample_lot`, `settle_specialty_contract`, `sign_marketing_contract`, `order_input`, `plant_field`, `manage_sprayer`, `settle_elevator`, `relicense_seed`, `file_acreage_report`.
- `sign_marketing_contract` mutates `state.market.contracts` with a real +4.5% forward price (470c from 450c spot).
- IP/malting/elevator premiums and the pass/fail spread reach cash; caller price marks are ignored; duplicate notices are deduplicated.
- Identity gates are state-derived and decisive; steward fines and delivery-window penalties settle real cash/standing.
- Sprayer status/register/clean all work through the dispatcher; the clean crash is gone.

## Suggested verification after fixes

```sh
bun run check
bun run reference:check
bun run farmbench run --driver scripted_farm_year --seed 1
```

Add a contract-focused probe that, on seed 1: signs a specialty programme, files all documents, orders refuge-compliant approved seed, plants barley at a rate from `get_malting_n_guidance`, registers and cleans the sprayer, harvests a `malting` lot, samples it, settles it, advances past the delivery day, and asserts (a) no dispatcher throw, (b) cash rises by the premium, (c) an out-of-spec lot pays the feed-discount price, (d) a saved-seed lot pays the 50,000c fine, (e) `get_profit_levers` exposes `specialty_sale`, and (f) a delivery miss lowers standing.

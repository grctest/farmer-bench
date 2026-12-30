# 01 — Cash-crop detection in CRP

## Scope

`crpRentalNight` must withhold the CRP rental, post the documented 25,000 c fine (or lease clawback where applicable) and unenroll the parcel when the enrolled cover was cash-cropped.

## Docs

- `lat.md/information-programs.md#Programs` — `crp:<parcelId>` application marker, `crp_paid:<yearIndex>` once-per-year marker, calibrated rental band and cap.
- `lat.md/finance-night.md#Transfers and compliance` — the October sweep and the 25,000 c planted-cover breach fine.
- `lat.md/land-water.md#Reconsidered land enterprises` — conservation easement boundary (adjacent).

## Source anchors

- `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` (line ~379)
- `src/farmbench/engine/finance/transfers-night.ts#crpCoverCashCropBreached` (line ~368, file-private)
- `src/farmbench/engine/finance/transfers-night.ts#crpPaymentDay` (line ~358)
- `src/farmbench/tools/registry/leases.ts` — `enroll_crp` (order 30, ~2456) and `unenroll_crp` (~2599)
- `src/farmbench/tools/registry-work-order-planting.ts` — records the `crp_planting` violation (~941)
- `src/farmbench/engine/programs.ts#crpConservationConflict` (~265)

## Runtime probe — positive (engine path)

Setup on seed `1`:

1. `buy_land {parcelId:'crp_ready_strip_35'}` → `OK`; price 6,300,000 c + 126,000 c closing = 6,426,000 c; new field `F-002` (35 ac).
2. `file_acreage_report {crop:'corn', filedAcres:35}` → `OK`, key `acreage_report:0:corn:35:1`.
3. `enroll_crp {parcelId:'crp_ready_strip_35'}` → `OK`, `annualPaymentCents: 936250`, `nextPaymentDay: 275`, app key `crp:crp_ready_strip_35`.
4. `order_input` seed-corn, `configure_machine` (`row_crop_tractor_150` + `planter_8row`), `plant_field {fieldId:'F-002', cropId:'corn', frostOverride:true}` at day 120 → work order `WO-001` completes; stand `emergence` (corn).
5. Direct engine call `crpRentalNight(day-275 night state, {clock:` ... `night`, seed:'1'}`) with the live `emergence` corn stand.

Observed (engine-probed):

| Observation | Value |
|---|---|
| Cash delta | **−25,000 c** (fine only; rental not posted) |
| `programsState.applications` | `crp:crp_ready_strip_35` **removed** |
| `programsState.funds` | `crp_paid:0 = 1` |
| Notice | `CRP_BREACH: CRP cover on crp_ready_strip_35 was planted; rental withheld, parcel unenrolled` |
| Ledger posting | `CRP breach: crp_ready_strip_35` → fines debit 25,000 / cash credit 25,000, onceKey `settlement:crp-breach:crp_ready_strip_35:0` |

This confirms the intended gate: a live cash-crop stand withholds the rental and unenrolls with the documented fine.

## Runtime probe — dispatcher night tick

Same setup, then `clockAtTick(day 275 morning)` and one real `advance_one_day` (`dispatcher.ts`).

| Observation | Value |
|---|---|
| Stand at day 275 morning | `emergence` (corn) |
| Stand at day 276 morning | **`failed`** |
| CRP rental posted | **936,250 c debit to cash / credit `gov_payments`** (onceKey `crp_paid:0:crp_ready_strip_35`) |
| `crp:crp_ready_strip_35` after night | **still present** (not unenrolled) |
| `crp_paid:0` | 1 |
| `CRP_BREACH` notice | **none** |
| Inspection lottery | `Inspection fine: crp_planting (VIOL-0-120-1)` — 25,000 c |

The stand was already recorded as a `crp_planting` violation at planting time (`registry-work-order-planting.ts`), yet the sweep paid the rental. The day-275 night tick's crop phenology ran before finance and demoted the stand from `emergence` to `failed`; `crpCoverCashCropBreached` explicitly ignores `stage === 'failed'` (line ~374), so the breach was not seen. This is a real **paid double-dip** outcome and not merely a skipped-day artifact: any stand that fails or is harvested before the October sweep is invisible to the sweep.

## Runtime probe — harvested stand + recorded violation

State with `crp:crp_ready_strip_35` enrolled, a recorded `crp_planting` violation for `F-002`, and **no** live `cropStand` (simulating a harvested crop) at day 275 night:

| Observation | Value |
|---|---|
| Cash delta | **+936,250 c** (full rental paid) |
| `funds` | `crp_paid:0 = 1` |
| `applications` | `crp:crp_ready_strip_35` **still present** |
| `CRP_BREACH` notice | none |

`crpRentalNight` never consults `state.extendedSystems.compliance.violations`, so a recorded cash-crop violation does not block the rental.

## Root cause

`crpCoverCashCropBreached(state, parcelId)` (file-private, `transfers-night.ts` ~368) only inspects the **currently live non-failed `cropStand`** on fields of that parcel. It ignores:

- the current-year `crp_planting` compliance violation recorded by `registry-work-order-planting.ts` (~941), and
- crops harvested before the day-275 sweep (stand cleared), and
- failed stands (`if (field.cropStand.stage === 'failed') return false;`).

The sweep also depends on Night system ordering: crop phenology runs before `crpRentalNight`.

## Adjacent land-enterprise boundary (source-verified)

`lat.md/land-water.md#Reconsidered land enterprises` documents `enterpriseUse` taking easement acres out of cropping. `plant_field` fails closed with `PRECONDITION_FAILED` when `field.enterpriseUse !== undefined` (`registry-work-order-planting.ts` ~685), and `enrollLandEnterprise` gates restricted cropping (`land-enterprises.ts` ~261). No easement/cropping bypass was observed.

## Status

- Evidence class: `runtime-probed` (engine + dispatcher), `source-verified` (code paths)
- Outcome: **negative finding** — the documented withholding fires only for a live stand; the `crp_planting` violation path is not enforced by the sweep.

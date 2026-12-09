# Findings and fixes

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

## F-81-1 (Medium) — AUM-to-acre conversion is identity, so per-AUM pricing equals per-acre

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/lease-engine.ts#GRAZING_ACRES_PER_AUM` (line 94), consumed by `clampAnimalUnitMonths` (line 141) and the per-AUM grazing band (lines 104-105).
- **Re-verified:** `lease-engine.ts:94,103-106,141` (source-verified) - the constant is still 1, so AUM and acre bases still price identically.
- **Why:** `GRAZING_ACRES_PER_AUM = 1`. An animal-unit-month is treated as exactly one acre, so `lease_pasture`'s two advertised bases (per acre vs per AUM) price identically, and the AUM capacity clamp is just the acre count. The persona's central edge — AUM math distinct from acreage — collapses to acreage. This is a source arithmetic equivalence, not a runtime claim.
- **Exact fix:** set `GRAZING_ACRES_PER_AUM` from forage demand (e.g. AU forage requirement ÷ seasonal usable kg/ha) or make it a published input to `grazingLeaseCents`; keep `clampAnimalUnitMonths` using the same constant and expose it in the per-AUM quote.
- **Positive regression:** lease the same field once by acres and once by the equivalent AUM at the same per-unit rate; the two annual rents must differ whenever the conversion is not 1, and the AUM basis must record the converted acres.
- **Negative regression:** supplying both bases still returns the "not both" `VALIDATION_ERROR`.

## F-81-2 (Low) — `lease_pasture` echoes honored rate inputs as `ignoredArgs`

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/leases.ts#lease_pasture` (lines 1210-1214, 1430-1435).
- **Re-verified:** `leases.ts:1210-1214` (source-verified) - `rateCentsPerAcre`, `rateCentsPerAum` and `animalUnitMonths` are still listed in `ignoredArgs` while all three feed the quote (`:1218-1291`).
- **Why:** `ignoredArgs` includes `rateCentsPerAcre`, `rateCentsPerAum` and `animalUnitMonths` whenever supplied, although all three feed the quote. The result misleads the agent into thinking its pricing inputs were discarded.
- **Exact fix:** only list inputs actually discarded, or rename to `appliedArgs` for the honored values.
- **Positive regression:** a per-AUM call returns the AUM-priced rent and does not name `rateCentsPerAum`/`animalUnitMonths` in `ignoredArgs`.
- **Negative regression:** a call with both bases still fails validation unchanged.

## F-81-3 (Low) — Current implementation-map documents cited by the prompt are absent

- **Evidence class:** source-verified (filesystem).
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`.
- **Re-verified:** none of these four files exists in the current `lat.md/` listing (source-verified filesystem); `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` do exist.
- **Why:** the prompt names these as the current map, but none exists in this checkout, so prior status is historical only.
- **Exact fix:** restore the documents or update the prompt's map list.
- **Positive regression:** `lat locate "remediation state"` resolves.
- **Negative regression:** a missing doc is not treated as evidence of currency.

## New findings (enhancement pass)

## NEW-01 (Critical) — `establish_paddock` creates caller-priced forage that grazing converts into NAV-valued feed reserve

- **Evidence class:** source-verified (source arithmetic proves the mint; no runtime probe).
- **File/symbol:** `src/farmbench/tools/registry/housing.ts#establish_paddock` tool (`:1053-1113`); `src/farmbench/engine/housing.ts#creditGrazedIntake` (`:533-554`); credit callers `tools/registry/housing.ts:640` (`rotate_pasture`) and `:828` (`graze_paddock`); `src/farmbench/engine/livestock-reserves.ts#NOMINAL_FEED_VALUE_CENTS_PER_KG` (`:64`); `src/farmbench/engine/scoring.ts#collectRawSums` (`:570-572`).
- **Why:** `establish_paddock` accepts caller `acres` and `forageKgHa` (capped at `PASTURE_FORAGE_CEILING_KG_HA` = 4,000) with no cash cost, no seed purchase, no owner hours and no binding to a pasture field - it only checks that paddock acres do not exceed total farm acres (`engine/housing.ts:454-464`). `rotate_pasture`/`graze_paddock` then call `creditGrazedIntake`, which adds the eaten kilograms to `feedReserveKg` and values them at 30 c/kg in `feedReserveValueCents`; `collectRawSums` sums that value into inventory for NAV. A 100-acre paddock holds 100 × 0.404686 × 4,000 ≈ 161,874 kg ≈ 4.86M cents of created value before any cost (source arithmetic, not a runtime claim). The same class exists on a smaller scale in `assign_pasture`, which seeds `forageKgHa` at 1,200 for free when the field has none (`tools/registry/housing.ts:956-963`).
- **Exact fix:** establish a paddock only from real pasture: require a pasture field/lease source and debit its `forageKgHa` (or charge a seed/establishment cost), persist a paid basis; make `creditGrazedIntake` cap the credited value by the forage actually debited from a persisted field or paddock and never exceed the herd's real feed need; remove the free 1,200 kg/ha seeding in `assign_pasture` (require the field to already carry forage or buy seed).
- **Positive regression:** establishing a paddock with no pasture source is refused (or creates zero forage); after grazing, `feedReserveValueCents` rises by no more than the value of forage removed from the field/paddock.
- **Negative regression:** a paddock that already has persisted forage still grazes and credits normally, and a herd's NAV does not increase from a graze beyond the debited forage value.

## NEW-02 (Medium) — `lease_pasture` prices caller acres/AUM beyond the bound field while recording the field's acres

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/leases.ts#lease_pasture` (`:1242-1270` pricing inputs, `:1280-1291` rent, `:1355-1361` recorded agreement).
- **Why:** with a bound `fieldId`, `acres` is forced to `boundField.acres` (`:1270`) and the pasture assignment validator only ever sees that bound acreage (`:1310-1314`), but `annualRentCents` is computed by `grazingLeaseCents` from the caller's `rawAcres` (`:1280-1281`) or from a `boundedAum` clamped against `max(quotedAcres, boundField.acres)` (`:1242-1268`). A caller can therefore lease a 100-acre field while paying rent on 1,000 caller acres or 1,000 AUM, and the recorded `annualRentCentsPerAcre` is then clamped independently (`:1358-1360`), so the agreement's per-acre rate, annual rent and acres disagree.
- **Exact fix:** when a field is bound, price only from `boundField.acres` (ignore/reject larger caller acres or AUM with `CAPACITY_EXCEEDED`), and derive `annualRentCentsPerAcre` from `annualRentCents / acres` without a second independent clamp (or reject when the band clamp would change it).
- **Positive regression:** `lease_pasture` on a 100-acre field with `acres: 1000` either fails `CAPACITY_EXCEEDED` or records 100 acres with rent exactly 100 × rate; `annualRentCents / acres` equals the recorded per-acre rate.
- **Negative regression:** an unbound lease with 1,000 caller acres still materializes a 1,000-acre field and prices it as before; per-AUM leases within field capacity are unchanged.

## Enhancement pass summary

- F-81-1: **Confirmed** (Medium) - `GRAZING_ACRES_PER_AUM = 1` unchanged.
- F-81-2: **Confirmed** (Low) - honored rate inputs still echoed as `ignoredArgs`.
- F-81-3: **Confirmed** (Low) - the four named lat.md map files are absent in this checkout.
- NEW-01: **New** (Critical) - free caller-priced paddock forage credited into NAV-valued feed reserve.
- NEW-02: **New** (Medium) - rent priced on caller acres/AUM beyond the bound field.
- Stage-3/verification correction: `establish_paddock` **does** exist as a public tool (`tools/registry/housing.ts:1053`); the original "no public paddock-creation tool" claim was wrong.
- Invalidated: none.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-PADDOCK` - Paddock forage/value derived from engine state, not caller price. Source: `engine/housing.ts; tools/registry/housing.ts`. Test: `tests/unit/engine/enh-paddock-pricing.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->

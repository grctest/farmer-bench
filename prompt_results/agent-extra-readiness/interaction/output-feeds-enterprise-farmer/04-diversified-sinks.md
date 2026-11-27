# Stage 4 — Diversified sinks

## Question

Do `applyDigestate` and `convertFieldToEnergy` actually consume field/output quantities and post their effects exactly once?

## Intended contract (docs)

`lat.md/enterprise-economics.md#Diversified enterprises` says `convertFieldToEnergy` records a solar/wind site on the field and as a structure, stops crop development via `energyUse`, and `settleEnergyContracts` pays contracted revenue at most once per year; `buildDigester` gates on herd size and `applyDigestate` "returns nutrients through the soil path". `lat.md/tool-catalog.md#Info, compliance, and systems` registers the diversification tool group.

## What works

- All named helpers have live callers: `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` invokes `convertFieldToEnergy` (line 81), `buildDigester` (line 135), `applyDigestate` (line 185), `settleEnergyContracts` (line 113) and `settleBiogasRevenue` (line 162).
- `--seed 1` (funded 200,000,000c, one 100-head herd): `build_digester` → `OK DIGESTER-0-1`, capital 6,000,000c. `convert_field_to_energy {fieldId:'FIELD-ENERGY-2', technology:'solar'}` → `OK`, `siteId ENERGY-0-1`, capital 900,000c for 1 acre, structure added, `field.energyUse {technology:'solar', installedDay:1}`, one energy site. A second call → `ALREADY_CONVERTED`; no phantom inventory lot was created (`zeroQuantityLots []`). This stage's "consume input once / no phantom lot" contract holds.
- `settle_energy_contracts` → `OK` with 48,000c on the first call, `ALREADY_SETTLED` on the second. The once-per-year guard is `site.lastSettledYearIndex !== clock.yearIndex` in `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts:547-563`.
- `apply_digestate` is rejected on an energy site with `FIELD_IS_ENERGY_SITE` (`applyDigestate:802-804`), so the two sinks cannot double-apply to the same field.

## What is broken or missing for an AI agent

- **`applyDigestate` is an unbounded, free soil-nutrient mint.** `src/farmbench/engine/diversified-enterprises.ts#applyDigestate:787-820` computes `nitrogenKgHa = max(1, round(head*0.02))` and adds `head*0.5` `residueKgHa` on every call, with no digester-output/digestate inventory consumption and no ledger posting. Two calls in the same morning produced soil N **95 → 97 → 99** and residue 100 kg/ha; `ledger.postings` stayed at 3 (only the digester capital posting). The timestamps `lastDigestateDay`/`lastDigestateYearIndex` it writes (lines 815-816) have no reader anywhere in `src/` — only declarations in `src/farmbench/engine/state/field-state.ts:192-193`. An agent can pump soil N indefinitely for free, contradicting "consume once / post effects once" and `lat.md/design-decisions.md#Gameability resistance`.
- **`settleEnergyContracts` pays less than the published annual figure.** The probe's `annualRevenueCents` was 120,000 but the settled cash was 48,000 — the metered path at `diversified-enterprises.ts#settleEnergyContracts:565-587` applies `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4`. `lat.md/enterprise-economics.md#Diversified enterprises` only says it "pays contracted revenue at most once per year", so the doc does not disclose that only a floor is normally paid.
- `settleEnergyContracts` and `settleBiogasRevenue` have no nightly/system caller (only the tool handlers above), so an agent that never invokes them forfeits the revenue; this is by design but must be discovered from the tool docs.

## Fix

1. Add a once-per-field-per-day (or per-year) guard in `applyDigestate` using the existing `lastDigestateDay`/`lastDigestateYearIndex` before mutating soil, and derive `nitrogenKgHa`/`residueKgHa` from a real consumed digestate quantity (e.g. a digester-output lot decremented through `consumeInventoryQuantity`), with a ledger posting for any hauling/labour cost.
2. Document the metered floor in `lat.md/enterprise-economics.md#Diversified enterprises` (and expose `ENERGY_CONTRACTED_FLOOR_SHARE` in `get_enterprise_status`) so the 48,000c vs 120,000c difference is not a surprise.
3. Add a regression test that calling `apply_digestate` twice in one phase changes soil N at most once.

## Evidence citations

`src/farmbench/engine/diversified-enterprises.ts#applyDigestate:787`, `#convertFieldToEnergy:388`, `#settleEnergyContracts:547`, `#buildDigester:643`; `src/farmbench/engine/state/field-state.ts:192-193`; `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries:113,135,185`; `--seed 1` probe fields `energyAndDigestate.digestate.nitrogen`, `.postingsBefore/After`, `.convert`, `.settle`.

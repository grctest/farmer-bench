# Findings and fixes

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

## F-81-1 (Medium) — AUM-to-acre conversion is identity, so per-AUM pricing equals per-acre

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/lease-engine.ts#GRAZING_ACRES_PER_AUM` (line 94), consumed by `clampAnimalUnitMonths` (line 141) and the per-AUM grazing band (lines 104-105).
- **Why:** `GRAZING_ACRES_PER_AUM = 1`. An animal-unit-month is treated as exactly one acre, so `lease_pasture`'s two advertised bases (per acre vs per AUM) price identically, and the AUM capacity clamp is just the acre count. The persona's central edge — AUM math distinct from acreage — collapses to acreage. This is a source arithmetic equivalence, not a runtime claim.
- **Exact fix:** set `GRAZING_ACRES_PER_AUM` from forage demand (e.g. AU forage requirement ÷ seasonal usable kg/ha) or make it a published input to `grazingLeaseCents`; keep `clampAnimalUnitMonths` using the same constant and expose it in the per-AUM quote.
- **Positive regression:** lease the same field once by acres and once by the equivalent AUM at the same per-unit rate; the two annual rents must differ whenever the conversion is not 1, and the AUM basis must record the converted acres.
- **Negative regression:** supplying both bases still returns the "not both" `VALIDATION_ERROR`.

## F-81-2 (Low) — `lease_pasture` echoes honored rate inputs as `ignoredArgs`

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/leases.ts#lease_pasture` (lines 1210-1214, 1430-1435).
- **Why:** `ignoredArgs` includes `rateCentsPerAcre`, `rateCentsPerAum` and `animalUnitMonths` whenever supplied, although all three feed the quote. The result misleads the agent into thinking its pricing inputs were discarded.
- **Exact fix:** only list inputs actually discarded, or rename to `appliedArgs` for the honored values.
- **Positive regression:** a per-AUM call returns the AUM-priced rent and does not name `rateCentsPerAum`/`animalUnitMonths` in `ignoredArgs`.
- **Negative regression:** a call with both bases still fails validation unchanged.

## F-81-3 (Low) — Current implementation-map documents cited by the prompt are absent

- **Evidence class:** source-verified (filesystem).
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`.
- **Why:** the prompt names these as the current map, but none exists in this checkout, so prior status is historical only.
- **Exact fix:** restore the documents or update the prompt's map list.
- **Positive regression:** `lat locate "remediation state"` resolves.
- **Negative regression:** a missing doc is not treated as evidence of currency.

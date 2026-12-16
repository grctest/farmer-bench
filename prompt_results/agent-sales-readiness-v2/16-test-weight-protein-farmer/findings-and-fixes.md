# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Medium) — Accepted malting quality earns no spot premium

- **Where:** `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality`
  (`valueFactor` up to 1.08) → `crop-completion-harvest.ts#applyHarvestCompletion`
  → `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, which caps a
  lot value above the market quote unless `stateDerivedValueFactor` is true
  (`spotQuoteForLot` does not pass it). Contract premium lives in
  `specialty-contracts.ts#maltingBarleySettlementCents` (150 c/bu at the
  elevator).
- **Observed:** hitting the protein band raises the stored value factor but not the spot price; only a malting contract pays the premium. A malting lot with no contract settles exactly like `US No. 1`.
- **Fix:** pass `stateDerivedValueFactor: true` when the lot carries a persisted malting grade (the factor is engine-derived), or publish `maltingPremiumRequiresContract: true` in the band readout and sale preview.

## F2 (Low) — `yieldPotential` is quality-blind by name

- **Where:** `src/farmbench/engine/yield.ts#yieldPotential`.
- **Observed:** it contains no quality/protein term; quality enters through `biologicalYield` and harvest. The name invites an agent to over-trust it as the whole yield model.
- **Fix:** document that it is the pre-stress ceiling and that quality multiplies at `biologicalYield`.

## F3 (Low) — `harvestGrade` ignores protein

- **Where:** `src/farmbench/engine/harvest.ts#harvestGrade`.
- **Observed:** it consumes moisture and test weight only; protein is handled by the malting channel. The two-channel design works but the prompt's expectation is not met.
- **Fix:** optional `proteinPct` parameter (default unchanged) or explicit docs.

## F4 (Low) — No committed protein-band probe

- **Where:** `docs/reference/scripted-year-baseline.json` lens set.
- **Observed:** no artifact compares low/high-protein lots.
- **Fix:** add a deterministic fixture that plants barley with low vs. band N programs and asserts settled cents with and without a malting contract.

## Non-findings (checked, no defect)

- Test weight is fully consumed by `harvestGrade` and priced by the canonical table.
- N program → protein → lot stamp has a complete chain and split applications compose.
- `sell_spot` settles the engine quote and rejects caller prices.
- Malting out-of-spec is capped to feed at settlement.

# Findings and fixes - 40 malting-barley settlement farmer

Verdict: **partial**. The malting premium and feed discount are real ledger
amounts and both constants are consumed, but the receipt misreports the
settlement, the claim reads stale germination, and two outlets apply different
malting gates. Severities: **3 high, 6 medium, 4 low**. Source-only audit:
runtime not re-probed.

## High

### H1 - The malting receipt reports the commodity figure, not the posted settlement
- Evidence: cash posts `maltingSettlementCents`
  (`src/farmbench/tools/registry/markets-specialty.ts:1555-1573`,
  `1789-1822`) but the response returns `settlementCents: amount`
  (`markets-specialty.ts:1352-1356`, `1575`) plus `ipSettlementCents`
  (`:1585`).
- Fix: return `settlementCents: maltingSettlementCents` and a separate
  `commoditySettlementCents`.

### H2 - The claim reads harvest-time seed germination, while storage decay updates the lot
- Evidence: claim input `report.germinationPct`
  (`markets-specialty.ts:1468-1482`) is stamped from the planted seed lot at
  harvest (`src/farmbench/engine/crop-completion-harvest.ts:756`, `1386`);
  `advanceStoredCropQuality` decays `lot.germinationPct`
  (`src/farmbench/engine/crop-quality.ts:1519-1585`) and the shared refusal
  re-grades from lot state (`crop-quality.ts:2325-2350`).
- Fix: recompute the claim from current lot moisture/germination/DON with
  `maltingBarleyQuality` at settlement.

### H3 - Two divergent malting settlement authorities
- Evidence: specialty path requires a signed `malting_barley` contract and
  harvest-report specs (`markets-specialty.ts:1423-1493`); elevator path pays
  the premium from `lot.grade` + DON/Fusarium only, without a contract
  (`src/farmbench/tools/registry/logistics.ts:1806-1818`). Both call
  `maltingBarleySettlementCents` (`markets-specialty.ts:1555`,
  `logistics.ts:1831`).
- Fix: extract one `settleMaltingLot` helper used by both outlets with the same
  gates.

## Medium

### M1 - `MALTING_SPEC_REQUIRED` names a read tool as the fix
- Evidence: `enablingTool: 'get_specialty_terms'` (`markets-specialty.ts:1450`,
  `1500`) while the missing input is the field N program
  (`crop-completion-harvest.ts:750-780`).
- Fix: point at the N-program/fertilizer recording tool.

### M2 - Germination is seed-derived and defaults to 96%
- Evidence: `resolvedSeedGerminationPct` returns 96 for an absent seed lot
  (`src/farmbench/engine/crop-completion.ts:378-398`), so the ≥95 gate passes
  with no grain evidence.
- Fix: derive germination from harvested-lot state.

### M3 - Claim status is not exposed before settlement
- Evidence: `maltingContractClaimStatus` is only called in
  `settle_specialty_contract` (`markets-specialty.ts:1468`); observation lacks
  it (`src/farmbench/engine/observe-views.ts:855`).
- Fix: add a read-only claim-status tool or observation row.

### M4 - Premium duplicated between terms and constants
- Evidence: `specialty-contracts.ts:733` (`malting_barley` terms 150) vs
  `src/farmbench/engine/market-sale-paths.ts:709`
  (`MALTING_PREMIUM_CENTS_PER_BU` 150); the malting branch uses the constant
  (`markets-specialty.ts:1542`).
- Fix: one authority.

### M5 - Elevator malting gate ignores stored germination and effective grade
- Evidence: `specsMet = lot.grade === 'malting' && ...`
  (`logistics.ts:1806-1818`) while `effectiveGrade` already accounts for stored
  decay (`:1799`).
- Fix: gate on `effectiveGrade` and current lot germination.

### M6 - The protein `valueFactor` curve does not price the settlement
- Evidence: `maltingBarleyQuality.valueFactor`
  (`crop-quality.ts:1932-1937`) feeds lot value at harvest
  (`crop-completion-harvest.ts:1255`) while settlement pays `price + 150`
  (`markets-specialty.ts:1542`).
- Fix: use one curve for both.

## Low

### L1 - No N program silently drops the lot to feed at 0.7
- Evidence: `crop-completion-harvest.ts:783-788`.
- Fix: emit an explicit notice/alert.

### L2 - No per-contract quantity accounting
- Evidence: `settledLotIds` only (`markets-specialty.ts:1039-1045`,
  `1884-1903`).
- Fix: track delivered quantity and close the contract.

### L3 - Rotation/quality history is not observable
- Evidence: harvest report `qualityHistory` (`crop-completion-harvest.ts:1347-1352`)
  is not surfaced by `observe-views.ts:855`.
- Fix: publish it in the sales slice.

### L4 - Spec band is inline literals in the tool
- Evidence: `markets-specialty.ts:1456-1457`, `1506-1507`.
- Fix: read the band from the terms row.

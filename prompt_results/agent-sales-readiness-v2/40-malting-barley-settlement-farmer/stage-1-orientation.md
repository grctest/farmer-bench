# Stage 1: Orientation

Do observation and quality reads expose protein, moisture, germination and malting terms?

## Design intent

lat.md/crops#Crop quality and rotation memory: barley quality is persisted and remembered; lat.md/marketing-channels#Specialty contracts: terms publish the spec band.

## Source-verified evidence

- `get_specialty_terms` (`markets-specialty.ts:793`) publishes the malting programme terms (`specialty-contracts.ts:699-709`); rejection responses carry `specBand` for protein 9–12.5, moisture ≤13.5, germination ≥95 (`markets-specialty.ts:1437-1444`, `:1487-1494`).
- Persisted spec lives on `lot.harvestReport` (`crop-completion.ts:2250-2275`) and is read at settlement (`markets-specialty.ts:1423-1468`).
- Observation `identityPreserved` slice (`observe-views.ts:932-947`) maps a `grade === 'malting'` lot to programme `malting_barley` but calls `specialtyProgrammePremiumCentsPerBu(lot.programmeId)` — undefined for such lots, so it reports `premiumCentsPerBu: 0` (`specialty-contracts.ts:983-986`).

## Verdict

PARTIAL — spec and terms are readable, but the observed malting premium is zero though settlement pays 150c/bu.

## Finding (MEDIUM)

Observation understates the malting premium by reporting 0 for lots identified only by `grade === 'malting'`.

**Evidence:** observe-views.ts:932-947; specialty-contracts.ts:983-986; market-sale-paths.ts:293

**Fix:** When `programmeId` is null but `lot.grade === 'malting'`, return `MALTING_PREMIUM_CENTS_PER_BU` in the observation slice (or resolve the `malting_barley` terms row) so the agent sees the payable premium.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)

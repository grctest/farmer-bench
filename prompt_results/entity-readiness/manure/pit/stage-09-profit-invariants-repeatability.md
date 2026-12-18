# Stage 9 — Profit, invariants and repeatability (`pit`)

All statements **source-verified**; no runtime probe. Economics are **not established**.

## Evidence matrix

| Gate | Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|---|
| Invariants | Mass conservation: `filled − applied − hauled − windrowFeed − clampLoss` equals sum of facility `levelKg` within 1 kg; facility/condition/windrow/haul caps checked from imported constants. | `manure-invariants.ts#assertManureStorageMassConservation` `:322-375`; `invariants-extra.ts#assertManureStorageState` `:1376-...`, caps `:1397-1404`; `state/invariants.ts:200-201`. | source-verified | Pass |
| Tick durability | `assertStateInvariants` runs around the tick; notices, ledger, level and marks persist. | `engine/tick.ts#runTick`; `state/invariants.ts#assertStateInvariants` `:127`, manure calls `:200-201`, `:652`, `:675`. | source-verified | Pass |
| Year boundary | Per-year haul records (`haulsForYear`), stamp-keyed penalties, windrow `builtYearIndex/curedOnYearIndex`, `recordsRetainedThroughYearIndex` all use crop-year ordinals; condition carries across wear nights. | `manure-storage.ts#haulsForYear` `:733-740`; `compliance.ts:707`, `:713`; `scoring-nav-helpers.ts:64-74`; `finance/structure-wear-night.ts:33-46`. | source-verified | Pass |
| NAV / scoring | Pit registration cost derated by condition is inside `structures`; MMP retained filing fee inside `obligations`; neither double-counted. | `scoring-nav-helpers.ts#manureFacilityNavValueCents` `:46-58`, `#complianceLiabilityNavValueCents` `:64-74`; `scoring.ts:789,859,995`; `lat.md/scoring.md:29,41,43`. | source-verified | Pass |
| Technical repeatability | Second-cycle mechanics exist (per-year caps reset, idempotency stamps, compounding condition, pool snapshot) but were **not** exercised by a fixed-seed dispatcher probe. | Static evidence above; no runtime execution. | source-verified (static) | Not re-probed |
| Economic viability | Cost/price authorities exist but no fixed-seed season was run; reference profitability is not entity profitability. | `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY` `:318-324`; `MANURE_PROVISIONAL_CENTS_PER_KG` `:725`; freight `elevator.ts#freightCostCents`; `AMENDMENT_PROFILES.compost.costCentsPerAcre=4200` (`soil-amendments.ts:29-37`); MMP fees `manure-management.ts:17-25`. | source-verified | Not established |

## Worked source-derived reconciliation (arithmetic only, no run)

- A 13,000 kg pit: registration `round(13,000 × 1.2) = 15,600c`; storage AU `13,000 × (1/25) = 520 AU` ⇒ `mmpApplicable(520) = true` ⇒ initial filing fee 25,000c, annual fee `clamp(520 × 15 = 7,800c, 1,500–50,000c) = 7,800c`. These are **source-derived**, not settled by a run.
- If a Night's herd-pool delta exceeds total headroom, `clampLossKg` is debited from the pool and a 12,000c pit overflow fine is posted once per episode. Mass ledger remains balanced because `filledKg` includes gross generation and `clampLossKg` the rejected portion.
- Haul revenue is `kg × catalog-or-1.2c/kg` minus freight; the minted lot is zero-book-value and `sell_bulk_lot` returns `revenueCents:0`, so the same kilograms cannot be sold twice. Compost returns mass at `floor(feedstock × 0.55)` with documented shrink and pays 4,200c/acre through `applySoilAmendment`.

## Verdict

**Not verifiable (economics / fixed-seed repeatability).** Technical support is source-verified and invariant-checked; no 365-day run, no dispatcher probe and no profitability figure is claimed. Guard paths fail safely by static construction; a second-season mass-balance claim would require execution, which the operator forbade.

## Resolved since prior audit

- **Historical F-01 (Low): "invariant hardcodes 12/12/24 caps" — RESOLVED.** `manure-invariants.ts:7-11` and `invariants-extra.ts:70-74` import `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS`, `MAX_MANURE_HAULS` from `manure-storage.ts`; cap assertions use those constants (`manure-invariants.ts:357-364`, `invariants-extra.ts:1397-1404`). A cap change now propagates without editing the invariant. **source-verified current.**
- The prior "Not verifiable" repeatability row is unchanged; this audit likewise does not claim a run. **historical** lead only.

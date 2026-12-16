# Findings and fixes - The beet defoliator + lifter set (beet_defoliator_lifter)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| BT9-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| BT9-COLD-CAP | Medium | Open | No annual cap on cold-exposure condition loss |
| BT9-COOP-GATE | Medium | Historical, not re-verified | The 0.8 co-op fallback is not a hard contract gate |
| BT9-CLAMP-PREFLIGHT | Medium | Historical, not re-verified | Full-clamp preflight covers bushel lots only |

## BT9-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 4462500c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 8500000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 1848750c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 4462500c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## BT9-COLD-CAP - No annual cap on cold-exposure condition loss

**Severity:** Medium  
**Status:** Open

**Claim.** `machineColdExposureLossPct` can charge up to 8% condition per exposed night. `applyMachineColdExposure` decays the loss as `1/(1+0.25n)` over the year's exposures but never caps the number of exposures or the annual total, so an unstored machine parked out all winter keeps losing condition past the point where storage would have paid.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` computes `min(8, severity x (4 + coldStartRisk x 16))`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` multiplies by `max(0.1, 1/(1+exposureCount*0.25))` and increments `coldExposureCount` with no cap, applying condition through `withRecomputedResale`.

**Fix.** `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`

**Regression scenarios.**

- Positive: A laid-up machine takes zero exposure loss, and an exposed machine accumulates bounded loss with a documented annual cap.
- Negative: A machine exposed for every freezing night of a season must not fall below `GROUNDED_CONDITION` purely from cold exposure without an intentional, disclosed design.

## BT9-COOP-GATE - The 0.8 co-op fallback is not a hard contract gate

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** Sugar beet is described as co-op-contract-only, but a sale without a contract can still settle at a 0.8 fallback price instead of being refused, so the contract is economically soft rather than a gate.

**Evidence.** Prompt note records BEET-01; the fallback is in `src/farmbench/engine/crop-quality.ts#sugarBeetQuality` / market path and the contract state is in the co-op seam. Not re-probed.

**Fix.** `src/farmbench/engine/crop-quality.ts#sugarBeetQuality`

**Regression scenarios.**

- Positive: A beet delivery with no co-op contract is refused with the contract-enabling tool; a contracted one settles at the full grade price.
- Negative: A contracted delivery must not be penalised by the fallback.

## BT9-CLAMP-PREFLIGHT - Full-clamp preflight covers bushel lots only

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The clamp-capacity check before lifting is bushel-oriented, so a full beet clamp measured in tonnes can be missed.

**Evidence.** Prompt note records BEET-02; capacity is `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`. Not re-probed.

**Fix.** `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`

**Regression scenarios.**

- Positive: A full clamp blocks the lift with a storage-enabling tool for any lot unit.
- Negative: A clamp with room accepts the lift without changing the sugar/tare grade.

Back to the [pack index](README.md).

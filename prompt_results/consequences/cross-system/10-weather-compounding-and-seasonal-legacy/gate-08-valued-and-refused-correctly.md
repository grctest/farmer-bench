# Gate 8 - Valued and refused correctly

**Verdict: PASS** for refusal/anti-laundering parity; valuation caveats are
F-10-05 and F-10-01.

Evidence class: **source-verified**.

## Trace tuple

| Tuple field | Value | Evidence |
|---|---|---|
| Public tool/action and schema | `harvest_field`, `sell_spot`, `sell_product`, `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting` | `src/farmbench/tools/registry-work-order-harvest.ts`; `registry/markets-tool-sell-spot.ts`; `registry/insurance.ts` |
| Registration/availability predicate | `availableToolsForState`; livestock-only tools need the livestock domain | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | harvest completion, sale settlement, insurance claim handlers | `crop-completion-harvest.ts`; `market-sale-paths.ts`; `insurance-engine.ts` |
| Engine mutation | lot grade/value/quantity, herd value, cash, policy claim fields | **source-verified** |
| Scheduler/Night caller | harvest work-order completion; Night insurance settlement | `crop-completion-harvest.ts`; `finance/insurance-night.ts` |
| Persisted state | `inventory[].grade/valueCents/moisturePct/testWeight/storageQuality`; `livestock[]`; `insurance.policies` | `state/storage-state.ts`, `state/types.ts` |
| Observation/alert | grade/discount reasons on saleable lots; refusal codes; claim notices | `observe-views.ts`; `insurance-engine.ts#insuranceDenialNotice` |
| Recovery action | drying, replant, cull, claim appeal | Gate 7 |
| Buyer/disposal outlet gate | `saleRefusalFor` -> `CROP_QUALITY_REFUSED_CODE`; `lotConsumptionBlock`; `storagePestBuyerGate`; `livestockSaleGate` | `market-sale-paths.ts`; `food-safety.ts#lotConsumptionBlock`; `storage-logistics.ts#storagePestBuyerGate`; `livestock-sale-gate.ts#livestockSaleGate` (471) |
| Ledger/NAV settlement | `settledLotPriceCents` is the single outlet price; indemnity from `indemnityCentsFromPolicy`; NAV `computeNav` | `market-sale-paths.ts#settledLotPriceCents`; `insurance-engine.ts#indemnityCentsFromPolicy` (371); `scoring.ts#computeNav` |
| Exact source symbol and evidence class | `capture-quality.ts#harvestGradeForCrop` (2738); `tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS` (77) - **source-verified** | this session |

## Same truth at every gate

| Damage | Reaches valuation | Reaches refusal | No caller relief |
|---|---|---|---|
| Season quality (hail/flood/heat/frost) | `seasonQualityIndex` -> `cumulativeQuality` -> test weight, biological yield, harvest value factors | hard refusals from lot-carried moisture/splits/FM/DON/malting (`cropQualityRefusal`) | caller `grade`/`moisture`/`price` keys echoed in `ignoredArgs` |
| Root frost on stored lots | `applyRootFrostExposure` reduces quantity/value and regrades the lot | consumption block for unsafe lots | caller readings ignored |
| Drought-stressed lots | `droughtLotGradeCeiling` clamps the grade from persisted severity | same ceiling at every outlet | `WATER_OUTLET_OVERRIDE_KEYS` refused |
| Livestock heat/cold | herd value, health, mortality, NAV `herdConditionCents` | `livestockSaleGate` blocks clinical sickness/quarantine/withdrawal | caller health/price keys refused |
| Damaged structures | `structureWriteDownCents` in NAV | n/a | n/a |
| Insurance | policy fields + notice/document flags settle indemnity | invariants forbid a paid claim without a covered, noticed claim (`invariants-insurance.ts#assertInsuranceState`, committed-artifact `lat.md/invariants.md`) | caller cannot set `settledCents` |

## Bypass attempts and results

| Attempt | Result | Evidence |
|---|---|---|
| Caller weather override on harvest | **blocked** - harvest frost gate never reads a caller forecast; it derives its own | `registry-work-order-harvest.ts` 512-531 (comment "Seeded weather is authoritative") |
| Caller grade/moisture/price override | **blocked** - echoed as `ignoredArgs` | `tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS` |
| Lot relabel at another buyer | **blocked** - one lot-quality record prices every outlet | `crop-operations.md` design; `market-sale-paths.ts#lotQualityPricingInputs` |
| Donation to neutralize standing | **neutralized** - donated standing points are subtracted before NAV | `scoring.ts#environmentalQualityBreakdown` 636-653 |
| Year rollover to clear damage | **blocked** - no reset (Gate 5) | `clock.ts#advancePhase` |
| Replant to clear damage | **partially succeeds** - quality floor 0.85 with cleared history (F-10-06) | `emergency-response.ts#applyPlaybookAssetEffect` (191) |

## Caveats

- F-10-01: the harvest frost refusal is real, but the wrapper that would assert parity with the canonical field gate has no production caller.
- F-10-05: on grid-enabled runs the harvest valuation multiplies the season index by a one-day grid quality factor, so the same weather stress can be priced twice.

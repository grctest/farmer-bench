# Surface 2 — caller grade / price labels

**Design intent:** `lat.md/flowers.md#Markets and settlement` — "Caller-supplied prices and
grades are ignored"; florist grade bands come from persisted flower quality.
`lat.md/marketing-channels.md#Specialty contracts` — caller discount is clamped; a failed
grade reduces payable cash. `lat.md/tool-domains.md#Ignored argument policy` — declared
caller attestation keys are echoed in `ignoredArgs`.
`lat.md/compliance-trade.md#Documents and label constraints` — refused-lot grade/hold keys
cannot clear a block.

## Authorities (current source)

- `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS` (77–95):
  `grade`, `gradeId`, `gradeLabel`, `grade_label`, `moisture*`, `health*`, `priceCents`,
  `price`, `priceCentsPerUnit`, `price_per_unit` are classified as never-authoritative.
  `#callerAttestationIgnoredArgs` (102–105) returns the present keys; `#ECHOED_SOURCE_ARG_KEYS`
  (112–116) admits them only as an echo contract. The dispatcher merges these into every
  result's `ignoredArgs` (`dispatcher.ts:172–182, 1370–1372`).
- `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade` (235): the single flower
  sale-grade authority — stamped lot grade if a florist grade, else persisted quality
  snapshot, else `cull`. Consumed by `market-channels.ts:160/195/234/710`, `markets.ts:203`,
  `value-added-processing.ts:67`, `community.ts:251`, `flower-enterprise.ts:524/741`.
  It accepts no caller argument.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (476–…): resolves grade
  from lot-carried quality (DON, germination, bruise, severe moisture) and persisted
  `refusalReason`, then applies the canonical haircut table
  (`GRADE_DISCOUNTS`/`DEFAULT_GRADE_DISCOUNT`, 367–376; `gradeDiscountFromPriceCents`, 384).
  A caller label cannot clear a persisted refusal (523–551, 560–603).
- `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`:
  - grade is `lot.grade` (1252–1258), never a caller `grade`; caller `grade`, `variety`,
    `varietyApproved`, `cleanoutHoursLogged/Required`, `offTypePct`, `isolationDistanceM`,
    `passedSpec`, `ipPremiumCentsPerBu`, `priceCentsPerUnit` are echoed as `ignoredArgs`
    (1319–1374).
  - `contaminationDowngrade(gradeInput, input['contaminated'] === true)` (1259–1262) is the
    one caller-supplied label that reaches pricing, and it only **downgrades** (F17-R7).
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts`: `ignoredPriceArgs` (106) collects
  `IGNORED_SALE_PRICE_ARGS` (`markets.ts:221`); caller price marks are echoed (859, 952).
- `src/farmbench/engine/markets.ts#sellSpotLot` (931–…): grade is `effectiveGradeForLot(lot)`
  (865), price is the engine quote; a caller price is only accepted when explicitly marked
  engine-derived (955).

## Static state-transition trace

| attempted label | settlement result (source-derived) |
| --- | --- |
| `settle_specialty_contract {grade:'florist_a', priceCentsPerUnit:100000}` on a `florist_c` lot | grade = persisted `lot.grade`; caller keys echoed in `ignoredArgs`; price from engine quote |
| caller `variety:'approved'` | ignored/echoed; `deriveIdentityRecord` uses persisted variety (304–324) |
| caller `discountCents` | clamped to 40 c/bu by `clampSpecialtyDiscountCents` (1336–1342) |
| `contaminated:true` | grade gets `_downgraded` suffix → lower haircut via `DEFAULT_GRADE_DISCOUNT` fallback; cannot upgrade (F17-R7) |
| flower lot graded `cull` at florist programme | `UNACCEPTED_GRADE` refusal before price (1119–1140) |
| unknown grade label in `settledLotPriceCents` | `DEFAULT_GRADE_DISCOUNT` (5%), never premium 0% |

## Rejection codes / score effects

- `UNACCEPTED_GRADE` (florist cull), `UNIT_MISMATCH` (bunch vs bushel), `SPECIALTY_PROGRAMME_REQUIRED`
  (self-label without a signed contract or sampled identity, 1053–1071).
- Ignored caller keys are returned in `ignoredArgs` rather than silently dropped — an agent
  sees its label was discarded.
- Grade haircuts and refusal-to-zero reduce payable cash; cash feeds `computeNav`
  (`scoring.ts:839`) and `profitCents` (`scoring.ts:1348`). No caller label can raise either.

## Verdict

**PASS.** Caller grade and price labels are ignored or echoed across specialty, spot and
flower outlets; settlement grade is state-derived. One informational nuance (F17-R7): the
`contaminated` boolean is a caller-controlled **downgrade** knob — safe in direction, but it
should be derived from persisted lot quality flags.

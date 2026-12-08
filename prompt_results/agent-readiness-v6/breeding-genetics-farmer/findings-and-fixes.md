# Findings and fixes — breeding and genetics farmer

Ranked Critical / High / Medium / Low. All findings are **source-verified**.

---

## BG-01 (Medium, scope corrected) — Pair inbreeding is shadowed by an individual's recorded coefficient

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-genetics.ts#selectMatings`
  (`src/farmbench/engine/livestock-genetics.ts:322-326`); same pattern in
  `#resolveCalvingGenetics` (`:538-550`).
- **Why:** `sire.inbreedingPct ?? dam.inbreedingPct ?? inbreedingForPair?.(sire, dam) ??
  inbreedingCoefficient(...)` uses an **individual's** own coefficient as the expected
  inbreeding of the **offspring**, and `??` only skips `null`/`undefined`. A sire recorded
  at `0` therefore forces the pair estimate to `0`, ignoring the dam and the pedigree
  calculation; a sire at `5` hides a closer dam relationship. `resolveCalvingGenetics`
  likewise takes `max(sireRecord.inbreeding, damRecord.inbreeding)` as the calf's
  inbreeding.
- **Exact fix:** always compute the pair estimate first
  (`inbreedingForPair?.(sire.id, dam.id) ?? pedigreeInbreedingPct(records, sire.id,
  dam.id)`), and only add an individual's coefficient as a separate diagnostic field.
  For calving, derive offspring inbreeding from the sire/dam pedigree, not from the
  parents' own coefficients.
- **Positive regression:** a sire recorded at 0% and a dam that shares a grandsire yields a
  non-zero pair inbreeding and may be rejected at the 6.25% ceiling.
- **Negative regression:** unrelated animals with recorded non-zero individual coefficients still produce a 0% pair estimate.

Re-verified with scope correction: the shadowing is real in the exported
`selectMatings` API, but the live `mating_plan` handler passes
`inbreedingForPair: pedigreeInbreedingPct(...)` and the ledger candidates it
builds carry no `inbreedingPct`
(`registry-livestock-depth.ts:995-1002`; `livestock-genetics.ts:591-601`), so
the live mating path is not shadowed. The calving/embryo-transfer path is
affected: `resolveCalvingGenetics` takes `max(parents' own coefficients)` and
`max(pedigree, that)` (`livestock-genetics.ts:538-550`), and is called at
`livestock-cohorts.ts:1334` and `advanced-reproduction.ts:352` (where
`sireId` is undefined, so the pedigree term is 0 and the donor's own
coefficient becomes the calf's inbreeding). Severity stays Medium because the
persisted offspring coefficient feeds the book-value discount
(`geneticsBookValueAdjustment`, `:751-773`). (source-verified)

## BG-02 — Dairy yield multiplier only rewards positive merit

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-genetics.ts#dairyPeakYieldKgForHerd`
  (`src/farmbench/engine/livestock-genetics.ts:848-859`).
- **Why:** `if (herdEpd <= 0) return base;` means a herd with below-reference milk EPD produces
  exactly the base yield instead of the documented ±10% band's lower half. Genetics can only
  raise production, never lower it, so a low-merit herd is over-valued and selection pressure is
  one-sided.
- **Exact fix:** remove the early return for `herdEpd <= 0` and let
  `factor = clamp(1 + cap * (herdEpd/reference - 1), 1-cap, 1+cap)` apply symmetrically;
  keep the `reference <= 0` guard.
- **Positive regression:** a herd at half the reference EPD yields `base * 0.95`, not `base`.
- **Negative regression:** a herd at the reference EPD still yields exactly `base`.

Re-verified: `dairyPeakYieldKgForHerd` (`livestock-genetics.ts:836-860`) still
returns `base` for `herdEpd <= 0` at `:851` before the symmetric clamp at
`:854-858`. (source-verified)

## BG-03 — Genetics book-value premium sums incommensurate EPD units

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-genetics.ts#geneticsBookValueAdjustment`
  (`src/farmbench/engine/livestock-genetics.ts:739-763`).
- **Why:** `epdTotal` adds every EPD number (birth weight in lb, milk in lb, marbling score,
  calving ease) into one scalar for both the reference animals and the herd, then compares
  the totals. Traits with larger numeric ranges dominate, and a pound of weaning weight is
  treated as one unit of the same thing as a marbling score. The resulting premium is not a
  meaningful genetic merit measure.
- **Exact fix:** compute a selection index with the enterprise's `DEFAULT_SELECTION_GOALS`
  weights after converting each trait to a common unit (`epdKg` for weights), then compare
  herd index to reference index.
- **Positive regression:** a herd with high weaning weight but low marbling gets a premium that matches the weighted index difference.
- **Negative regression:** a herd equal to the reference earns 0% premium.

Re-verified: `geneticsBookValueAdjustment` (`livestock-genetics.ts:725-775`)
still sums raw EPD values in `epdTotal` (`:739-744`) and compares herd to
reference totals (`:745-750`); the premium is consumed by live book value
(`registry-livestock-depth.ts:166-170`). (source-verified)

## BG-04 — Herd-structure projection ages replacement animals into an existing cohort

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-genetics.ts#projectHerdStructure`
  (`src/farmbench/engine/livestock-genetics.ts:408-431`);
  `#replacementPressureView` (`:679-698`).
- **Why:** each loop ages every cohort by one year before adding replacements to
  `cohorts[0]`, so newborn replacements are recorded at the youngest existing cohort's
  **aged** year instead of age 0. `replacementPressureView` also uses one `herd.ageDays`
  for every cohort. The projection is advisory (no live tick caller), but it overstates the
  age of replacements and thus their near-term cull value.
- **Exact fix:** insert replacements as a new `{ ageYears: 0, head: replacements }` cohort
  (merging with an existing age-0 cohort if present), and derive each cohort's age from
  its own persisted data rather than the herd scalar.
- **Positive regression:** with a single age-3 cohort, the year-1 snapshot contains an
  age-0 cohort of replacements and an age-4 cohort, not age-4 replacements.
- **Negative regression:** with zero cull rate the projection is unchanged across years.

Re-verified: `projectHerdStructure` still ages at `:416-422` before adding
replacements to `cohorts[0]` at `:423-429`; `replacementPressureView` still
derives one `ageYears` from `herd.ageDays` for every cohort at `:680-686`.
(source-verified)

---

## New findings (enhancement pass)

## NEW-01

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock-depth.ts#matingRecommendations`
  (999) → `src/farmbench/engine/livestock-genetics.ts#selectMatings` (308-311);
  schema owner `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema` (1413-1431).
- **Why:** `maxPairs` is read with `numberArg(input, 'maxPairs', 5)` and passed
  straight to `selectMatings`, which throws `RangeError` for a negative or
  non-integer value (`:309-311`). The generated argument schema types the key as
  a bare `number` with no minimum or integer constraint
  (`registry.ts:259-273`, `toolArgSchema:1421`), so `maxPairs: -1` or `2.5` is
  accepted at the boundary and the throw is classified as `HARNESS_ERROR`
  with `harness: true` (`tool-codes.ts:942-956`). A harness-classified attempt
  is excluded from ranking (`rankability.ts:71-90`) - one plausible agent
  typo poisons the whole run.
- **Exact fix:** clamp/validate in the handler
  (`maxPairs: Math.max(0, Math.floor(numberArg(input, 'maxPairs', 5)))`) or
  reject with a typed `VALIDATION_ERROR`; optionally add
  `{ type: 'integer', minimum: 0 }` to the generated schema for `maxPairs`.
- **Positive regression:** `maxPairs: -1` returns a typed validation result or
  is clamped to 0; no harness fault is recorded and the run stays rankable.
- **Negative regression:** `maxPairs: 5` still returns at most five
  recommendations, and the default (omitted) path is unchanged.

## Enhancement pass summary

| Finding | Disposition | Evidence |
| --- | --- | --- |
| BG-01 | Corrected (scope: live mating path not shadowed; calving/ET path is) | `registry-livestock-depth.ts:995-1002`; `livestock-genetics.ts:538-550`; `advanced-reproduction.ts:352` |
| BG-02 | Confirmed | `livestock-genetics.ts:851` |
| BG-03 | Confirmed | `livestock-genetics.ts:739-750`; `registry-livestock-depth.ts:166-170` |
| BG-04 | Confirmed | `livestock-genetics.ts:416-429,680-686` |
| BG-16 (prior lead) | Confirmed resolved | `advanced-reproduction.ts:515-523` |
| NEW-01 | New | `registry-livestock-depth.ts:999`; `livestock-genetics.ts:308-311`; `tool-codes.ts:942-956`; `rankability.ts:71-90` |

Counts: 3 confirmed / 1 corrected / 0 invalidated / 1 new. Runtime not re-probed.

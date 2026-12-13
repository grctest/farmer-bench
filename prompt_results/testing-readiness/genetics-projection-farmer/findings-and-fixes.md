# Findings and fixes - genetics-projection farmer

Ranked by severity. Runtime is **not re-probed**; findings are source-derived. No finding here
grants a scoring advantage - the helpers are unreachable from settlement - but two are real logic
defects in advisory code.

---

## F1 - LOW - `projectHerdStructure` merges replacements into the aged youngest cohort instead of opening an age-0 cohort

**Evidence**

`src/farmbench/engine/livestock-genetics.ts#projectHerdStructure`:

- every cohort is mapped to `ageYears + 1`;
- then `replacements` are added to `cohorts[0]`, which is now at least one year old;
- a new `{ ageYears: 0, head: replacements }` is pushed only when `cohorts[0]` is undefined.

So after year 1 no newborn cohort exists, and the youngest row mixes yearlings with this year's
replacements. The projection therefore overstates the age of replacement stock and understates
future breeding females.

**Fix**

In the replacement step, always unshift a fresh cohort:
`cohorts = [{ ageYears: 0, head: replacements }, ...cohorts]` (optionally merging with an existing
age-0 cohort if one can exist). Also validate each input cohort's `head` as a non-negative safe
integer before mapping.

**Regression scenarios**

- Positive: a single `{ ageYears: 0, head: 100 }` cohort with cull 0.2 and `years: 1` yields a
  snapshot whose age-0 row equals the replacement count and whose older row is 80.
- Negative: summing head across ages must stay stable absent culls (no head created or lost by
  the merge).

---

## F2 - LOW - `selectMatings` prefers one candidate's own inbreeding value over the actual pair coefficient

**Evidence**

`src/farmbench/engine/livestock-genetics.ts#selectMatings`:

```ts
const inbreeding =
  sire.inbreedingPct ?? dam.inbreedingPct ??
  input.inbreedingForPair?.(sire.id, dam.id) ??
  inbreedingCoefficient(sire.ancestors, dam.ancestors);
```

`sire.inbreedingPct ?? dam.inbreedingPct` short-circuits the pair calculation whenever either
individual has a value. Individual inbreeding is not the offspring's coefficient.

**Fix**

Resolve the pair first and use the individual values only as a fallback:
`input.inbreedingForPair?.(sire.id, dam.id) ?? inbreedingCoefficient(sire.ancestors, dam.ancestors)`
with `?? Math.max(sire.inbreedingPct ?? 0, dam.inbreedingPct ?? 0)` as the final fallback.

**Regression scenarios**

- Positive: a sire and dam each with `inbreedingPct: 1` but unrelated ancestors are accepted with
  a low pair coefficient.
- Negative: a sire/dam pair sharing a grandsire is rejected even when both individuals carry a
  low `inbreedingPct`.

---

## F3 - LOW - Misleading empty-result error and unlabelled caller assumptions on `get_genetics`

**Evidence**

- `registry-livestock-depth.ts` line ~258 returns
  `VALIDATION_ERROR` "genetics requires sire and dam candidates" whenever the ledger yields no
  pairs - but caller candidate arrays are deliberately ignored
  (`ledgerBreedingCandidates` puts them in `hypotheticalSires`/`hypotheticalDams`, which
  `selectMatings` never receives).
- `#getGeneticsStatus` forwards caller `cullRate`/`mortalityRate`/`growthRate` into
  `replacementTargetForHerd` and returns `replacementRate`/`replacementTargetHead`/`replacementDue`
  without a basis label, so a caller can present an assumption as state-derived status.

**Fix**

- Change the empty message to name the real fix: "no breeding-age sire/dam records in the
  genetics ledger; record animals or use breeding tools first".
- Add `replacementAssumptions: { cullRate, mortalityRate, growthRate, source:
  'caller' | 'default' }` beside the replacement fields, or label the fields
  `replacementBasis: 'assumption'`.

**Regression scenarios**

- Positive: a caller passing `cullRate: 0.9` sees the assumption echoed and labelled, while the
  herd record is unchanged.
- Negative: default calls still report the species default rates and no new state key.

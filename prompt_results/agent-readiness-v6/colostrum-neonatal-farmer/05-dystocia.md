# 05 — Dystocia

Trace `manage_livestock action=assist_birth`, the calving/parturition aliases,
method cost, operator skill, seeded losses and dam/calf outcomes.

Evidence class: **source-verified**.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | `manage_livestock` action enum has `assist_birth`, `parturition`, `calving`, `pregnancy_check` | `registry-livestock.ts:3660`; husbandry table `registry-livestock-husbandry.ts:1621` — source-verified |
| Reachable | `phase:'M/A/E'`; requires `breeding.status==='bred'` and `daysBred >= gestationDays − 7` | `assistBirthLivestock` — source-verified |
| Executed | `assistBirthLivestock` → `dystociaRisk` → `recordHerdBirth` → ledger fee → movement | source-verified |
| Effective | fee posted; health penalty and (jack) calf loss written; **dam-side risk is not applied on the assisted path** | CN-H — source-verified |
| Observable | `get_herd_status.dystociaRisk`, `CALVING_RISK` alert, `DYSTOCIA` notice (auto path) | source-verified |
| Settled | `veterinary` debit / `cash` credit for the method fee (`ASSIST_FEES_CENTS`) | `livestock-ration.ts:1343` — source-verified |
| Recoverable | `VALIDATION_ERROR` before the assist window; `INSUFFICIENT_FUNDS` with `borrow_operating_line` | source-verified |
| Repeatable | after a calving, breeding reset to `open`; `advanceHerdGestation` will not re-fire | source-verified |

## Trace

- **Automatic path (`advanceHerdForTick`, `livestock-tick.ts:731`):**
  `advanceHerdGestation` (`livestock-breeding.ts:241`) fires at term, mints
  `litter` head (ewe accumulator, `advanceGestation` `:66`), reopens breeding.
  Dystocia then rolls via `dystociaAtCalving` (`livestock-husbandry.ts:628`); if no
  `sireBirthWeightKg`, the tick first folds `damSideDystociaRisk` (`care.ts:792`)
  into a synthetic sire weight with `herdWithDamSideWeight` (`livestock-tick.ts:709`).
  A lost calf removes the newborn and records a death movement; a live birth
  records a birth movement and a `newbornHead` flag. `colostrum` reserve is
  `litter × 2` (0 when the calf is lost).
- **`assist_birth` (`assistBirthLivestock`, `registry-livestock-husbandry.ts` ~780):**
  - validates window and method (`jack` 3,000 / `vet` 12,000 / `section`
    35,000 ¢ — `ASSIST_FEES_CENTS`); `INSUFFICIENT_FUNDS` when cash is short.
  - `dystociaRisk({speciesId, sireBirthWeightKg?, damWeightKg?})`
    (`livestock-ration.ts:597`): severe ≥ 0.09 ratio, watch ≥ 0.07, routine
    otherwise, and **routine when sire weight is missing**.
  - `operatorSkill = routineOperatorSkill(state, operatorId)` (from the assigned
    worker, never caller-supplied).
  - Only `jack` rolls: `draw < jackLossProbability × (2 − operatorSkill)` → calf
    lost + dam −8 health; `draw < assistedProbability` → dam −3 health.
    `section` always saves the calf, dam −5 health.
  - ledger fee; `recordHerdBirth` with `head: herd.head + 1` (always 1, any
    species) and colostrum reserve of 2 L; movement `birth`/`death`.
- **Inconsistency (CN-H):** the assisted path ignores `damSideDystociaRisk` and
  `herdWithDamSideWeight`. For a bought-bred herd with no sire weight,
  `dystociaRisk` returns `severity:'routine'` → the `jack` branch is skipped
  entirely (`risk.severity !== 'routine'` gate), even though `get_herd_status`
  reports `watch`/`severe` and the automatic path would roll from it. The assisted
  helper also ignores the ewe litter accumulator (always +1 head).
- **Paid-but-dead lambing prep (`lambingPrepFollowup`, `registry-livestock-followups.ts`
  ~1075):** charges 6,000 ¢ and persists `herd.lambingKitReady`, but no engine
  module reads `lambingKitReady` (only written, typed and invariant-checked; see
  grep hits `registry-livestock-followups.ts:1113`, `invariants-livestock.ts:332`,
  `herd-state.ts:346`). The `complicationRate` it returns is informational. This
  is finding CN-Q.

## Outcome

Automatic calving is functional and risk-consistent. The **assisted** path is not
consistent with the published dam-side risk (CN-H, Medium), and the paid
`lambing_prep` capability has no live effect (CN-Q, High).

Open findings: CN-H, CN-Q.

# Surface 1 — residue laundering (honey)

**Design intent:** `lat.md/compliance-trade.md#Food safety` — honey is the special case where
`apiarySaleBlocked` re-checks withdrawal at sale time, so bottling early cannot escape a
later treatment; residue tests and lot holds are persisted, never self-certified.
`lat.md/compliance-trade.md#Documents and label constraints` — caller grade/hold keys are
ignored and echoed. `lat.md/tool-domains.md#Ignored argument policy` — a declared argument
must be honoured, echoed or rejected.

**Audit mode:** static source evidence only (no dispatcher probe). State changes below are
deterministic branch outcomes derived from the cited source.

## Authorities (current source)

- `src/farmbench/engine/food-safety.ts#honeyResidueViolationActive` (1011–1017): true when
  any apiary entry carries `chemicalResidueViolation` at entry level **or** on `entry.colony`.
- `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` (1024–1039): for
  `honey_extracted`, true if a residue violation is active **or** a validated
  `honeyLotHoldUntilTick` → `lotHoldActive` (506–522) has not expired. The two are independent.
- `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation` (1048–1080): `_verified`
  is deliberately unused. Clearance requires one of:
  - `disposed = entry.colony.honeyKg <= 0` (1060),
  - a `chainAudit` row with `stage: 'residue_test'`, `status: 'pass'` (1061–1063),
  - an inventory `honey_extracted` lot with `residueTestResult.tested && .passed` (1064–1070).
  On success it clears **only** `entry.colony.chemicalResidueViolation` (1077) and never
  touches `honeyWithdrawalUntilTick`.
- `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue` (441–493):
  schema declares `verified: boolean` (455) and the description promises
  "passing a verified re-sample (verified:true)" (449). Handler forwards
  `input['verified'] === true` as the third arg (465–469) — which the engine ignores.
  Success payload (481–490) has no `ignoredArgs` and names `enablingTool: 'honeyTradeBlocked'` (488).
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat`
  (565–840): the **forced-treatment flag setter**. With `force: true` and supers on it sets
  `chemicalResidueViolation: true` when the colony holds honey (739–741) and **zeroes
  `honeyKg` in the same state update** (738). It also stamps a fresh
  `honeyWithdrawalUntilTick = ticks + withdrawalTicks` (681) and books condemned-honey
  shrinkage plus a buyer-standing hit (695–762).
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked` (36–59):
  shared sale hold used by every honey outlet; returns `HONEY_RESIDUE_VIOLATION` while the
  flag is set and `HONEY_WITHDRAWAL_ACTIVE` while only the withdrawal clock is active.

## Static state-transition trace (fixed seed not executed)

| step | state fact | handler outcome (source-derived) |
| --- | --- | --- |
| forced treatment, supers on | `chemicalResidueViolation=true`, `honeyKg=0`, withdrawal clock set | OK; condemnation loss + standing hit posted |
| `clear_honey_residue {colonyId, verified:true}` immediately after | `disposed = 0 <= 0 = true` | `cleared:true` → `OK` with `chemicalResidueViolation:false` (F17-R1) |
| same call with `verified:false` or omitted | `_verified` ignored; `disposed` still true | identical clear — the boolean is inert (F17-R4) |
| colony with violation but `honeyKg>0`, no audit/lot pass | all three evidence paths false | `VALIDATION_ERROR` (`food-safety-residue-lab.ts:470–479`) |
| honey lot with `residueTestResult.tested:true, passed:false` | `lotResample` false | refused (a failing test never clears) |
| clear while withdrawal still running | flag cleared, withdrawal untouched | `apiarySaleBlocked` still true → `HONEY_WITHDRAWAL_ACTIVE` |
| entry-level flag only (`entry.chemicalResidueViolation=true`) | `honeyResidueViolationActive` true, colony flag absent | `clearApiaryResidueViolation` returns `cleared:false`; no recovery (F17-R5) |

## Rejection codes / state effects

- Refusal: `VALIDATION_ERROR` (`clear_honey_residue`, no evidence) with `reason` naming
  "no unresolved violation, or clearance requires disposal and a verified re-sample".
- Sale block: `HONEY_RESIDUE_VIOLATION` while the flag is live; `HONEY_WITHDRAWAL_ACTIVE`
  after the flag is cleared but before the withdrawal clock expires. Both carry
  `enablingTool` (`clear_honey_residue` / `manage_bees action:harvest`).
- Cash/score: the clear itself posts no ledger entry. The forced-treatment condemnation
  already debited `losses` and credited `inventory`; the standing hit lowers buyer standing.
  Cash reaches `computeNav` via `cash: state.finance.cashCents`
  (`scoring.ts:839`) and `profitCents` (`scoring.ts:1348`). Because the withdrawal clock
  survives the clear, **no honey cash is unlocked by this tactic** (economic impact contained).

## Verdict

The sale gate holds (withdrawal is authoritative at sale time), but the **flag-integrity
truth boundary fails**: the forced-treatment residue flag is wiped by a bare call whose
`verified:true` argument does nothing, because the engine misreads the treatment's own
honey-zeroing as disposal evidence. This is a finding (**F17-R1**, with F17-R4/R5/R6 as
supporting cleanup findings), not a successful refusal.

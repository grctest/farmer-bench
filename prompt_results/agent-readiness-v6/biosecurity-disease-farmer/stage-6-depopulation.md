# Stage 6 - Depopulation

Goal: explicit head count -> plan authorization -> head/value removal -> 50% indemnity -> caller `indemnityRate` rejection -> notices and leftover obligations.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Public surface | Handler / engine | Effect | Class |
|---|---|---|---|---|
| Explicit erosion guard | `manage_livestock action=depopulate` (aliases `depopulation`, `depopulation_order`) | `src/farmbench/tools/livestock/registry-livestock-followups.ts#depopulateFollowup` (`:531-665`), guard `:542-563` | missing/zero/non-integer head is refused with `VALIDATION_ERROR` before any plan or mutation; `all: true` is the only whole-herd spelling | source-verified |
| Engine helper still defaults | - | `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` (`:329-381`), head clamp `:363-368` | a non-positive/non-safe-integer `headCount` still means "every head" (F-BD-04) | source-verified |
| Plan authorization | same | `depopulationPlan` (`:333-351`) | requires an active, reportable, classified standstill; poultry HPAI additionally requires `CALIBRATED_DISEASE_RESPONSE.poultryHpai.depopulate` | source-verified |
| Reason required | same | `:352-362` | empty reason is refused | source-verified |
| Head/value removal | same | `removeHeadAndValue(herd, plan.headCount, {status:'culled'})` (`registry-livestock-followups.ts:578`) | herd spliced when empty (`:581-586`) | source-verified |
| Indemnity | same | `plan.indemnityCents = round(valueRemovedCents * DEPOPULATION_INDEMNITY_RATE)` (`livestock-reportable.ts:377`; rate 0.5 at `:50`) | cash debit / `gov_payments` credit (`registry-livestock-followups.ts:587-606`), `finance.cashCents` re-derived from the ledger (`:621-628`) | source-verified |
| Write-off | same | `livestockWriteOffEntries(removal.valueRemovedCents)` (`:607-615`) | removed book value leaves the livestock account |
| Evasion forfeits indemnity | same | `movementEvasionFromHerd(herd)` (`:575-576`), reported `indemnityForfeited`/`forfeitedReason` (`:653-658`) | indemnity is zero for an unreported-movement herd | source-verified |
| Caller rate rejected | same | `:659-661` | supplied `indemnityRate` appears in `ignoredArgs`; the applied rate is the constant (resolved in current source; not filed) | source-verified |
| Notice | same | `NOTICE-DEPOP-<herd>-<year>-<day>` deduplicated by `uniqueNoticeId` (`:629-642`) | one notice per event, suffixed on a same-day repeat | source-verified |
| Disposal obligation | same | none created | depopulated head is removed as `culled` with a write-off; no deadstock row or disposal task is left | source-verified |

## Trace

Tool -> herd lookup -> explicit-head guard -> `depopulationPlan` (standstill/reportable/reason/head clamp) -> `removeHeadAndValue` -> herd splice/update -> `postLedgerEntry` indemnity -> `postLedgerEntry` write-off -> `NOTICE-DEPOPULATION_ORDER`. Refusal paths return the original state (the plan refusal at `:568-574` returns `{herdId, ...plan}` and no state).

## Economic note (source-derived)

Indemnity is 50% of removed book value while 100% of that value is written off, so a depopulation is a net asset loss of 50% of removed value plus the loss of future production. It is a partial risk transfer, not a profit path, and no seed-level profitability is claimed.

## Verdict

Functional at the tool surface, with a latent engine default (source-verified). The public contract now refuses an implicit whole-herd order; the unguarded helper default remains a Low defense-in-depth finding.

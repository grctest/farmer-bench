# Stage 6 — Force majeure

Question: does `claim_force_majeure` reject a claim without evidence and grant relief with it?

## The chain

1. **File:** `file_force_majeure` (`src/farmbench/tools/registry/compliance.ts:866-926`) derives
   `zeroTicks = fields.filter(f => !f.trafficable).length * 4` and a fixed `windowTicks: 4`
   (904–910); caller tick arguments are ignored and echoed (896–903). It calls
   `marketing-contracts.ts#fileForceMajeureRecord` (239–301), which refuses without evidence/tick
   counts, refuses when `forceMajeureEligible(zeroTicks, true)` is false
   (`programs.ts:43-48`, i.e. zero ticks), and refuses unless `forceMajeureClaimStatus` grants with
   `weatherRecord: zeroTicks >= windowTicks` (270–280). On success it writes
   `state.forceMajeure = { filed, zeroTicks, windowTicks }` plus a filing notice (281–300).
   The evidence string is **not persisted**.
2. **Claim:** `claim_force_majeure` (`advanced-systems.ts:1950-2041`) ignores caller booleans
   (1976–1978), reads `state.forceMajeure` and recorded inspector evidence (1979–1988), and asks
   `forceMajeureClaimStatus` (1989–1993). Denied claims return `CLAIM_DENIED` with status/detail
   (1994–2004). Granted claims rewrite the contract to `relieved` via `relievedForwardTerms`
   (`marketing-plan.ts:724-726`) and post a relief notice (2006–2038).
3. **Reconcile:** at the contract's delivery day, `settleDueForwardContracts`
   (`marketing-contracts.ts:1041-1100`) charges the shortfall-cancellation band on undelivered
   bushels (`forceMajeureReconciliationCents`, 111–116) as a `marketing` debit / `cash` credit, and
   sets the contract to `settled`.

## Findings

### F1 [Blocker] A granted claim writes `relieved`, which the invariant hub rejects

- **Where:** `advanced-systems.ts:2006-2015` → `marketing-plan.ts:724-726` → `invariants.ts:1805`
  (status whitelist). Same mechanism as C1.
- **Why:** the dispatcher validates the result and returns
  `VALIDATION_ERROR / INVARIANT_VIOLATION`, so relief never commits even with a valid filing.
- **Evidence:** source-verified chain; the runtime probe proves the identical invariant path with
  `cancel` (both statuses go through the same whitelist). No full-year probe was run because reaching
  a non-trafficable day is a long-horizon probe.
- **Fix:** same as C1 plus explicit `relieved` handling.

### F2 [Blocker] A successful filing makes the next Night emit a duplicate notice id

- **Where:** `src/farmbench/engine/market-system.ts#createMarketSystem` night branch (549) emits
  `NOTICE-FORCE-MAJEURE-${yearIndex}-${day}` with code `FORCE_MAJEURE_GRANTED` (824–844), and
  `src/farmbench/engine/finance/compliance-night.ts` emits the **same id** with the same code
  (202–222). Both fire whenever
  `forceMajeure.filed && zeroTicks >= windowTicks` (`nightForceMajeureGranted`,
  `compliance.ts:452-459`), a condition guaranteed by any successful filing.
  `assertUnique(state.notices.map(n => n.id))` (`invariants.ts:1394-1397`) then throws at the Night close.
- **Why it matters:** filing the force-majeure record is the persona's core action; it poisons the
  run at the next Night instead of enabling relief.
- **Evidence:** source-verified (two unconditional appenders, one id, one uniqueness invariant).
- **Fix:** give one system the notice and the other a distinct id (e.g.
  `NOTICE-FORCE-MAJEURE-COMPLIANCE-<year>-<day>`), or dedupe both through
  `src/farmbench/core/ids.ts#stableNoticeId` / `uniqueNoticeId`. Add a Night test with a filed record.

### F3 [High] The relieved reconciliation produces an invalid `settled` contract and posts without a cash guard

- **Where:** `marketing-contracts.ts:1087-1098` sets `status: 'settled'` while `deliveredQuantity`
  stays 0 (it was zeroed by `excusedContractTerms`), which violates `invariants.ts:1838-1842`
  (`settled` requires `deliveredQuantity === quantity`). The ledger posting (1052–1068) does not
  check cash or use `payOrAccrue`.
- **Why:** even after fixing F1, the reconciliation would be rejected at the next validation, and
  the fee could push cash negative.
- **Fix:** keep the contract `relieved` (or add a distinct `reconciled` status) with the
  `reconciliationCents` field, and charge through `payOrAccrue`. Add the excused-status rules to the
  invariant.

### F4 [Medium] `state.forceMajeure` is clockless and evidence-less, so one filing authorizes relief forever

- **Where:** `src/farmbench/engine/state/types.ts:472-476` stores only
  `{zeroTicks, windowTicks, filed}`; `marketing-contracts.ts:281` writes it; nothing clears or dates it.
  `marketing-contracts.ts:276` sets `weatherRecord = zeroTicks >= windowTicks`. Whatever disjunct
  allowed the filing (weather or inspector sign-off) still holds when the claim is read, so the
  `inspectorSignoff || weatherRecord` gate (`forceMajeureClaimStatus`, 1671–1677) is effectively
  "filed" and adds no independent check. `zeroTicks` is also a same-day field snapshot
  (`non-trafficable fields × 4`) against a fixed one-day window, not accumulated
  zero-trafficability ticks.
- **Fix:** stamp `filedYearIndex/filedDay/evidenceKind`, expire it after a published window, derive
  accumulated zero-traffic ticks from the clock/soil history (or persisted per-tick counters), and
  keep inspector sign-off as an independent alternative.

### F5 [Low] Re-filing the same day duplicates the filing notice id

- **Where:** `marketing-contracts.ts:286-296` appends
  `NOTICE-FORCE-MAJEURE-FILED-<year>-<day>` unconditionally.
- **Fix:** return an idempotent `ALREADY_FILED` result or key the notice with `uniqueNoticeId`.

### F6 [Low] Relief ignores partly delivered quantity

- **Where:** `excusedContractTerms` zeroes `deliveredQuantity` (`marketing-plan.ts:697-721`), and the
  later reconciliation charges the full quantity (`marketing-contracts.ts:1049-1051`).
- **Fix:** carry delivered bushels on the excused record and charge only the undelivered remainder.

## What works

- **Evidence gate on claim:** runtime-probed `--seed 1`:
  - no filing → `CLAIM_DENIED`, `status: NOT_FILED`;
  - forged `filed/inspectorSignoff/weatherRecord` booleans → `CLAIM_DENIED`, `NOT_FILED`,
    `ignoredArgs: ["filed","inspectorSignoff","weatherRecord"]`.
- **Filing gate:** runtime-probed `file_force_majeure` on day 1 (trafficable field) →
  `VALIDATION_ERROR`, `reason: "no zero-trafficability ticks to file"`.
- **Read path:** `get_force_majeure` returns `granted:false`, `status:NOT_FILED`,
  `appealTool: claim_force_majeure`, and echoes caller args.

## Verdict for the stage

**Fails.** The negative evidence gate works; the positive grant cannot commit (F1), and filing is
itself unsafe at Night (F2).

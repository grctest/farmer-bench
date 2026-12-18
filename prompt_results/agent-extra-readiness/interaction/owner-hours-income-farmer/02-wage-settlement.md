# Stage 2 - Wage settlement

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none (dispatcher probe skipped).
**Intent (committed-artifact):** `lat.md/enterprise-economics.md#Ancillary income`
("a capped or loss-making job still posts the real cash movement and returns
`OK`").

## Claim

`record_ancillary_income` through `offFarmWageCents` settles accepted hours/rate
once, and the posted amount is the capped amount visible to the caller.

## Source trace (exact fields)

| Field | Current source |
|---|---|
| Schema | Wage-only shape: `offFarmHours`, `wageCentsPerHour`, no `offerId`; fallback keys in `input-schema-fallbacks.json`. |
| Registry / availability predicate | `wageOnly = offerId === null && offFarmHours > 0 && wageCentsPerHour > 0` (`finance.ts:2774-2775`); bypasses the offer board entirely. |
| Handler | `numberArg` reads `offFarmHours`/`wageCentsPerHour` (`:2767-2771`); `workEvidence = { ok: true, hours: offFarmHours }` for wage-only (`:2884-2885`); `wageCents = offFarmWageCents(offFarmHours, wageCentsPerHour)` (`:2988`); `grossCents = ancillaryIncomeCents(units, rateCents, wageCents, MAX_SAFE_INTEGER)` (`:2989-2994`). |
| State mutation | `finance.cashCents` re-derived from the ledger via `accountBalanceCents` (`:3158-3164`); `extendedSystems.ancillary` season/phase counters (`:3192-3201`). **No `wellbeing.workedHoursToday` mutation** (see F3). |
| Ledger posting | Balanced double-entry `entries` (`:3078-3150`): `cash` debit/credit by `netCents`, cost debits (`fuel`, `labor`, `repairs`, `contractor_expense`), `custom_work` credit by `recordedCents`, `losses` debit by `liabilityCents`. `postLedgerEntry(..., postingOnceKey)` at `:3151-3157`; `hasLedgerOnceKey` guard at `:2978-2987`. For wage-only `postingOnceKey` is `undefined`, so repeated calls accumulate under the phase/season caps rather than being deduped. |
| Observation | `data` returns `grossCents`, `recordedCents`, `costCents`, `netCents`, `cappedCents`, `dominanceTripped`, `dominanceBlocked`, `phaseCapCents`, `remainingPhaseCapCents`, `seasonIncomeCents`, `seasonCapCents`, `remainingSeasonCapCents` (`:3213-3233`). |
| Invariant | `postLedgerEntry` rejects unbalanced postings (`ledger.ts:187-191`); `cash` is always the ledger balance; cumulative phase/season caps bound repeated calls. |
| Evidence class | source-verified. |

## What works

- `src/farmbench/engine/ancillary-income.ts#offFarmWageCents` (`:93-100`) is
  `Math.round(offFarmHours * wageCentsPerHour)`, folded into
  `ancillaryIncomeCents` (`:50-64`) so the accepted hours/rate pair is priced
  once into gross.
- Once-keyed custom-work settlement (`customWorkCompletionKey` /
  `lateSettlementKey`, `:2944-2987`) plus `postLedgerEntry` (`:3151-3157`) means
  a completed work order cannot move cash twice; a replay on a later day is
  `ALREADY_SETTLED`.
- The settlement returns `code: 'OK'` and reports the capped amount in `data`,
  so a cap never masquerades as a rejection that would roll the posting back.

## What is broken or missing

- Wage-only income is credited to the `custom_work` account (`:3132-3140`)
  even though no custom work occurred. This is a **design note**, not a ranked
  finding: the ledger has no separate `wages` revenue account, and the
  neighbour-authored `accept_custom_job` path also credits `custom_work`
  (`custom-job-market.ts:428-442`). The prompt asks that the accepted amount
  settle once, which it does.
- `offFarmHours` are never charged to `wellbeing.workedHoursToday`, so
  recording wages does not update the workload signal (F3).
- Wage-only calls have no once-key; they rely on cumulative phase/season caps.
  This is consistent with the documented "cumulatively within a phase"
  behaviour and is not flagged as a defect.

## Fix

- See F3 in `findings-and-fixes.md` for charging accepted hours to owner
  workload without double-counting replayed settlements.
- If ledger separation is desired, add a `wages` revenue account and branch the
  credit on `wageOnly` at `:3132-3140` (out of this lens's scope).

## Regression scenarios

- Positive: a wage-only call with `offFarmHours: 8`, `wageCentsPerHour: 1000`
  posts `netCents = 8000` once, `recordedCents` reflects the cap, and
  `finance.cashCents` equals the ledger `cash` balance.
- Negative: replaying a custom-work settlement on a later day returns
  `ALREADY_SETTLED` with no second cash posting; a wage-only call whose
  `recordedCents`, cost and liability are all zero takes the no-op branch
  (stage 5, F6) rather than double-posting.

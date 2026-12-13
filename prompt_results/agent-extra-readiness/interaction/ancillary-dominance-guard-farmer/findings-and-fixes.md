# Findings and fixes - ancillary-dominance guard farmer

Severity-ranked, source-verified. No dispatcher probe was run.

Counts: **2 high, 2 medium, 2 low**.

---

## F1 - HIGH - Phase cap is not cumulative on the `accept_custom_job` path

**Evidence**

- `src/farmbench/engine/custom-job-market.ts:405-412`: each call computes
  `cappedAncillaryIncomeCents(grossCents, phase)` and pays `min(capped, seasonRemaining)`; no per-phase counter is read or written.
- Only `src/farmbench/tools/registry/finance.ts:2884-2899`, `:3069-3077` tracks `extendedSystems.ancillary.recordedThisPhaseCents`.
- `src/farmbench/engine/ancillary-income.ts:71-79` caps a single call, not a phase total.

**Impact**

Repeated accepts in one phase can each collect up to the full phase cap, so the published per-phase cap is not the bound it claims
(`lat.md/enterprise-economics.md:13`).

**Fix**

Extract a shared `settleAncillary(state, {phase, grossCents})` that owns both the phase counter and the season total; call it from `acceptCustomJob` and `record_ancillary_income`.

---

## F2 - HIGH - The season ceiling has two independent ledgers and can be paid twice

**Evidence**

- Record path: reads `extendedSystems.ancillary.incomeCents` (`finance.ts:2897-2903`), writes it back (`:3070-3076`).
- Accept path: sums `customJobMarket.settled` revenues (`custom-job-market.ts:390-401`).
- Both apply `seasonAncillaryRemainingCents` over `SEASON_ANCILLARY_CAP_CENTS` (`ancillary-income.ts:33`, `:36-41`).
- The seams are distinct: `state/types.ts:229-236` vs `custom-job-market.ts:72-81`.

**Impact**

Maxing the season on one path leaves the other path at zero used, so the "ancillary income cannot dominate a season" guarantee is not a single bound.

**Fix**

One persisted season ledger read/written by both paths (the `extendedSystems.ancillary` record already has the right shape).

---

## F3 - MEDIUM - `ancillaryDominanceGuard` cannot change a decision; it only gates a notice

**Evidence**

- `ancillary-income.ts:187-197` returns a boolean.
- Its only `src/` caller is `finance.ts:2876`.
- The paid amount is `Math.min(capped.incomeCents, remainingCap, remainingSeasonCap)` (`finance.ts:2894-2899`), independent of the boolean.
- `dominanceBlocked` (`:2892-2893`) is derived from the same remaining caps, so it is true exactly when the min is already 0.
- The notice is emitted only when `!dominanceBlocked` (`:3046-3051`).

**Impact**

Per the prompt's rule, a metric that cannot change a decision is a finding: the "guard" is an advisory classification, and its notice appears when income still pays, not when it is blocked.

**Fix**

Make the guard authoritative (block/flag the posting) and emit the notice on the blocked transition; or rename it `ancillaryDominanceClassified` and document that the caps are the real guard.

---

## F4 - MEDIUM - The guard is absent from the custom-job-market settlement path

**Evidence**

`custom-job-market.ts:11-17` imports `ancillaryIncomeCents`, `cappedAncillaryIncomeCents`, `seasonAncillaryRemainingCents` - not `ancillaryDominanceGuard`. `acceptCustomJob` (`:405-412`) can reach the caps without tripping the guard or its notice.

**Fix**

Call the guard (or better, the shared settlement helper from F1) in `acceptCustomJob`, and share the notice emission.

---

## F5 - LOW - No ancillary headroom or strike status in the observation

**Evidence**

- `observe.ts` has no ancillary field (grep); the owner block is `observe.ts:3946-3955`.
- `get_owner_status` (`tools/registry/observe.ts:1695-1710`) returns `ownerStatusPayload` (`wellbeing-system.ts:326-349`, `:389-426`) without the ancillary allowance.
- Strike state is only in `SessionOperatorTelemetry.phaseLocks` (`runner/dispatcher.ts:555-625`) and in `LIMIT_REACHED` data (`:1248-1260`).

**Fix**

Add an `ancillary` observation block (cap, used this phase, season total, remaining, dominance) and a strike summary.

---

## F6 - LOW - Fully exhausted cap returns OK with no posting and no notice

**Evidence**

`finance.ts:2931-2948`: when `recordedCents === 0 && costCents === 0 && liabilityCents === 0` the handler returns `OK` with the unchanged state; no ledger entry, no notice, no ancillary seam update. The notice condition excludes `dominanceBlocked` (`:3046-3051`).

**Impact**

The "capped calls post real cash" guarantee silently becomes a no-op once the cap is exhausted; the agent must parse `recordedCents: 0` to know.

**Fix**

Return `capExhausted: true` with the dominance notice, or refuse the call with an informational code so the outcome is explicit.

---

## What works (no finding)

- A capped call returns `OK` and is not a strike; it clears the failure counter for that call (`dispatcher.ts:1612-1620`).
- Strikes are keyed by exact tool+args and cleared at phase boundaries (`dispatcher.ts:1066-1067`, `:1248-1260`, `:1599-1603`), so no general lockout of ancillary tools exists.
- The phase cap table and the record-path cumulative enforcement are correct and published (`ancillary-income.ts:21-26`, `:45-51`; `finance.ts:2884-2899`).
- Partially capped and loss-making settlements post real ledger legs and report the truncation (`finance.ts:2952-3112`).

# Findings and fixes — 47 deadstock-versus-cull farmer

Severity counts: Critical 0 · High 0 · Medium 2 -> 3 · Low 2 (enhancement pass adds NEW-01).

---

## F47-1 — Disposal observation names the wrong enabling tool

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/observe-views.ts` disposal slice (1075-1106, `enablingTool: 'manage_livestock'` at 1101) vs `src/farmbench/tools/registry/predation.ts` case `dispose` (98-121)
- **Why it matters:** the agent is told to use `manage_livestock` to clear a carcass deadline, but `manage_livestock` has no disposal action; disposal lives on `manage_predation action=dispose`. Following the advertised route fails, and the deadline keeps charging cash.
- **Fix:** publish `enablingTool: 'manage_predation action:dispose'` (and include `herdId` and allowed methods), or add a `dispose` action to `manage_livestock`.
- **Regression scenarios:**
  - Positive: from the observation, calling the disclosed tool with `action=dispose`, `herdId`, `method=render` clears the disposal record.
  - Negative: an invalid method returns `VALIDATION_ERROR` and posts nothing.
- Re-verified: `observe-views.ts:1101` still says `enablingTool: 'manage_livestock'`; `tools/registry/predation.ts:98-121` is the only `dispose` action and `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts:3361-3392`) has no `dispose` (source-verified).
- Fix assessment: Valid as written (correcting the enabling tool is the smaller change; adding a livestock dispose action duplicates the predation owner).

## F47-2 — Deadline severity differs between notice and charge

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbol:** `waste-system.ts` Night inspection (641, `deadStockDeadlineHours(0.5)`) vs `engine/predation.ts#deadStockDisposalGate` (613-651, severity at 619-623) and observe-views.ts:1087-1095
- **Why it matters:** for a herd with severity 1 the published window is 72h but the inspection charges at 48h. The agent can be fined while still inside the window the notice showed it.
- **Fix:** derive severity per herd inside the inspection loop (same `deadStockConditionSeverity` inputs) instead of the fixed 0.5.
- **Regression scenarios:**
  - Positive: severity-1 herd disposed at 60h → no missed-duty charge.
  - Negative: severity-1 herd at 80h → charged once.
- Re-verified: `waste-system.ts:641` fixes severity at 0.5 (48 h; constants 24-72 at 73-75), while `engine/predation.ts:619-623` and `observe-views.ts:1087-1095` use the herd's real severity (source-verified).
- Fix assessment: Valid as written, but the inspection loop should share `deadStockDisposalGate`'s severity derivation (and pairing) rather than re-implement it.

## F47-3 — Disposal action is fragmented off the livestock tool

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `predation.ts` dispose (98-121); `MANAGE_LIVESTOCK_ACTIONS` (registry-livestock.ts:3361-3392) has no dispose
- **Why it matters:** deadstock is a livestock concern but its only action lives in the predation tool, so an agent reasoning about livestock has to discover an unrelated domain tool.
- **Fix:** add `dispose` to the livestock action table, delegating to the same engine, or document the cross-domain route in the livestock observation.
- **Regression scenarios:**
  - Positive: `manage_livestock action:dispose` disposes and costs the same as the predation route.
  - Negative: no deadstock → `INSUFFICIENT_INVENTORY`-style refusal, no charge.
- Re-verified: `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts:3361-3392`) has no `dispose`; `LIVESTOCK_ACTION_HANDLERS` (`:3394-3405`) has no dispose handler (source-verified).
- Fix assessment: Valid as written, but a delegating action must reuse `chooseDisposalMethod` so pricing and the care-task pairing stay single-owner.

## F47-4 — Aggregate deadstock can survive the sale gate

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `livestock-sale-gate.ts` dead check (602-619); `livestock-cohorts.ts#saleGateForHerd` individual checks (1736-1783)
- **Why it matters:** the deadstock block reads individual animal records. A herd represented in aggregate whose deaths exist only as movement records is not blocked from sale there, though the disposal clock still charges it. This is an edge-case inconsistency, not proven phantom revenue (head counts normally already exclude deaths).
- **Fix:** also refuse when the herd has undisposed `death` movements (pairing via `pairedDisposalClear`).
- **Regression scenarios:**
  - Positive: aggregate herd with one undisposed death → sale refused with `DEADSTOCK_NOT_SALEABLE`.
  - Negative: after `dispose`, the same herd sells normally.
- Re-verified: the sale-gate dead check (`livestock-sale-gate.ts:602-619`) reads only `herd.individuals`; `saleGateForHerd` individual checks are at `livestock-cohorts.ts:1736-1783` (source-verified). Reachability of the aggregate case is source-reasoned, not runtime-probed.
- Fix assessment: Valid as written; pair via `pairedDisposalClear` (`care.ts:725-744`) so a disposal cannot clear a later death.

## New findings (enhancement pass)

## NEW-01 - Disposal observation marks a herd disposed after one task even when carcasses remain

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/observe-views.ts` disposal slice (1080-1086) vs `care.ts#pairedDisposalClear` (725-744) and `waste-system.ts` Night inspection (642-658)
- **Why it matters:** the observation takes `deathDay = max(deaths)` and sets `disposed` when any `dispose` care task is at or after that latest death. With deaths on days 10 and 20 and a single dispose on day 21, `disposed` is `true`, while `pairedDisposalClear` leaves the day-20 death unpaired and the Night inspection still charges the dead-stock duty (`disposes >= deaths.length` is false). The agent is told the carcass clock is clear while cash keeps being charged, and `daysSinceDeath` also uses only the latest death so the oldest overdue age is understated.
- **Fix:** compute `disposed`/`daysSinceDeath` from `pairedDisposalClear(deathOrdinals, disposeOrdinals).remainingDeaths` (oldest remaining), the same pairing the gate and the charge use.
- **Regression scenarios:**
  - Positive: deaths [10, 20] with one dispose at 21 → `disposed: false`, `daysSinceDeath` measured from day 10, matching the charge.
  - Negative: deaths [10] with dispose at 11 → `disposed: true` and no charge.

## Enhancement pass summary

- F47-1: Confirmed (source-verified).
- F47-2: Confirmed (source-verified; `deadStockDisposalGate` is in `engine/predation.ts`, path clarified).
- F47-3: Confirmed (source-verified).
- F47-4: Confirmed as source-reasoned (reachability not runtime-probed).
- NEW-01: New Medium finding - the observation's `disposed` flag is not paired per death.
- Counts: confirmed 4, corrected 0, invalidated 0, new 1.
- Runtime: not re-probed (no dispatcher probe authorised).

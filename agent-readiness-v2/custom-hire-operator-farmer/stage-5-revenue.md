# Stage 5 — Revenue

**Question:** can the agent record ancillary/custom-work income that actually settles, respects cumulative phase caps and deadlines, and charges lateness?

## Intended behavior (design docs)

`lat.md/enterprise-economics.md#Ancillary income` says off-farm/custom work is "capped income with owner-hour conflicts"; `ancillaryIncomeCents`, `phaseAncillaryCapCents`, `cappedAncillaryIncomeCents`, `ancillaryDominanceGuard`, `customWorkMarginCents` and `customWorkLateLiabilityCents` price it. The module header (`src/farmbench/engine/ancillary-income.ts`:1) is explicit: `// @intentional-unwired: gross math is shared with record_ancillary_income; other helpers in this module are public API only.` `implementation-status.md` "Caller-trusted money exploits — fixed" records that the per-phase cap is now enforced cumulatively and capped/loss-making jobs post real cash and return `OK`.

## What works now (seed 1, verified)

`record_ancillary_income` (`src/farmbench/tools/registry/finance.ts#record_ancillary_income`:1519; implementation 1525-1783) is reachable in M/A/E and is a genuine settlement:

- **Under-cap job settles.** `{rateCents:100, units:50, fuelCents:100, laborCents:100, wearCents:100, travelCents:100}` → gross 5,000c, recorded 5,000c, cost 400c, net 4,600c, `OK`; cash 10,000,000 → 10,004,600. It posts a `cash` debit, cost-account debits and a `custom_work` credit.
- **Capped job posts real cash and returns OK (F1, FIXED).** `{rateCents:1000, units:8}` after the above → gross 8,000c, but with 5,000c already recorded this morning the remaining cap is 1,000c, so `recordedCents: 1000`, `cappedCents: 7000`, `netCents: 600`, `OK`; cash rose by 600c. There is no `ANCILLARY_CAPPED` code and no batch rollback (`finance.ts`:1645-1657, 1723-1735, 1770-1782). Regression: `tests/unit/tools/tier0-economic-exploits.test.ts` (`implementation-status.md`:96).
- **Cumulative per-phase cap enforced (F3a, FIXED).** `prior.capPhase`/`capDay`/`capYearIndex` and `recordedThisPhaseCents` (`finance.ts`:1615-1626, 1742-1745) mean a second job in the same morning only received the remaining 1,000c of the 6,000c cap (5,000 + 1,000 = 6,000).
- **Loss-making job posts the real loss and returns OK (F15, FIXED).** `{rateCents:100, units:10, costs 4,000}` → `netCents: -3000`, `OK`; cash fell by 3,000c via a `cash` credit entry (`finance.ts`:1668-1675).
- **Cap truncation no longer trips the lockout (F16, FIXED).** Because the result is `OK`, the dispatcher's failure counter (`src/farmbench/runner/dispatcher.ts`:1137-1147) is cleared rather than incremented.
- **Standing hit on late/failed work is real.** `daysLate:3, completed:true` → `standingHit: 15`, client reputation 50 → 35, `violations: 1` via `customWorkStandingHit` (`src/farmbench/engine/ancillary-income.ts#customWorkStandingHit`:156; `finance.ts`:1749-1769).
- `dominanceTripped` and `cappedCents` are reported in `data` (`finance.ts`:1614, 1655, 1778-1779).

## What is broken or missing now

1. **No sell-side offer pipeline; offers are dead code (F2, still open).** `record_ancillary_income` parses `custom_offer:` entries from `programsState.applications` (`finance.ts`:1530-1576) and a `custom_work_licence` flag (`:1577-1589`), but a `grep` over `src/` finds **no writer** for either — only a test (`tests/unit/engine/waste-rumour-ancillary.test.ts`) and these two reads. With no listed offers, rate/units comes directly from caller arguments (`finance.ts`:1591-1593). The tool description even says calls without an offer return `NO_OFFER` (`finance.ts`:1523-1524), but with an empty list they settle with caller-chosen numbers. Revenue remains self-reported with no neighbour demand, quote, job or counterparty — a money-minting surface constrained only by the per-call/phase cap.
2. **Late-work liability is never charged (F4, still open).** `customWorkLateLiabilityCents` (`ancillary-income.ts`:139, 25% + 10%/day up to 10 days) has **no tool callers** (only public barrels/engine-misc). Probe: a 3-day-late job paid the full 4,000c net and only lost reputation points — no liability posting, no offset against payout. `ownerHourConflict` (`:72`) and `offFarmWageCents` (`:82`) are likewise unwired (F12).
3. **Dominance guard is advisory only (F3b, still open).** `ancillaryDominanceGuard` (`ancillary-income.ts`:174) result is only echoed as `dominanceTripped` (`finance.ts`:1614, 1655, 1779); it is never read to reject or zero further income. The accumulated `extendedSystems.ancillary.incomeCents` (`finance.ts`:1739-1741) is never read anywhere else (`grep` confirms), so "can never dominate" is not enforced beyond the cap.
4. **Client identity is unvalidated (F14, still open).** `clientId` defaults to `'custom_work_client'` (`finance.ts`:1758-1762) and is never checked against `state.neighbours`. Probe: a bogus `clientId` was accepted, the standing hit landed on a phantom counterparty, and the job still settled.
5. **Documented margin helper is dead (N3, NEW).** `customWorkMarginCents` (`ancillary-income.ts`:119) has no tool caller; the payout computes an equivalent `netCents` inline (`finance.ts`:1644), duplicating engine math.
6. **`share_equipment` books a negative fee (F7, still open).** `src/farmbench/tools/registry/community.ts#share_equipment`:266 calls `applyCashLedger(..., 'custom_work', 'debit')` (`:290-298`), which debits `custom_work` and credits `cash`: seed 1 fee 5,000c reduced cash by 5,000c and produced negative `custom_work` revenue, despite the description promising "books a small custom-work fee."

## Exact fixes

- Seed a `custom_offer:` seam in the canonical opening and/or add a `post_custom_offer` tool with a published rate, unit count, deadline and licence flag; make `offerId` mandatory on `record_ancillary_income` and validate rate/units against the listed offer (F2).
- Call `customWorkLateLiabilityCents({ rateCents, units, daysLate })`, clamp to `recordedCents`, post a `losses`/`contractor_expense` debit offsetting `custom_work`, subtract from `netCents`, and include `liabilityCents` in `data` (F4).
- Make `ancillaryDominanceGuard` reject or zero further income in the phase once its threshold is reached, rather than only reporting it (F3b).
- Require `clientId` for late/failed jobs; reject ids not in `state.neighbours` with `UNKNOWN_NEIGHBOUR`; return the standing delta in `data` (F14).
- Use `customWorkMarginCents` for the payout instead of inline math (N3).
- For the "lend my machine, collect a fee" path, credit `custom_work` and debit `cash`; split `lend` (income) from `borrow` (expense) (F7).
- Call `ownerHourConflict(units, ownerHoursAvailable)` and use `offFarmWageCents` for the wage branch (F12).

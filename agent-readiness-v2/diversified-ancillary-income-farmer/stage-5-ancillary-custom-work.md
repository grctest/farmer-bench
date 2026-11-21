# Stage 5 — Ancillary and custom work

Ancillary/custom work is the most liquid diversified revenue path and the one that makes a seed-1 diversified year profitable. The v1 blocker — capped success being reported as a failure that self-locks — is now fixed; the documented pricing/conflict helpers remain unwired.

## Intended behavior

`lat.md/enterprise-economics.md#Enterprise economics#Ancillary income` says `ancillaryIncomeCents` computes income, `phaseAncillaryCapCents` caps it per phase, `offFarmWageCents` prices off-farm work, `ownerHourConflict` competes with farm chores, `cappedAncillaryIncomeCents` applies the cap, `ancillaryDominanceGuard` "stops ancillary income from dominating the score", and `customWorkMarginCents` / `customWorkLateLiabilityCents` price custom work and lateness (`src/farmbench/engine/ancillary-income.ts:1-186`). The tool is `record_ancillary_income` (`src/farmbench/tools/registry/finance.ts:1516-1786`). The current lat.md text itself records the fixed behavior: "a capped or loss-making job still posts the real cash movement and returns `OK`, with the capped amount reported in `data`" (`lat.md/enterprise-economics.md:11`).

## What works now

- `record_ancillary_income` is registered for `M/A/E` (`finance.ts:1516-1524`); its fallback schema exposes `rateCents`, `units`, `fuelCents`, `laborCents`, `wearCents`, `travelCents`, `daysLate`, `completed`, `clientId`, `offerId`, etc. It posts a real balanced ledger entry — net cash debit/credit, expense debits, `custom_work` credit — and recomputes cash (`:1659-1735`).
- **DA-3 is FIXED and verified.** The handler now:
  - enforces the cap **cumulatively** per phase via `recordedThisPhaseCents` / `remainingCap` (`finance.ts:1615-1626`);
  - posts real cash even when the job is capped or loss-making (`:1644-1676`);
  - **always returns `code: 'OK'`** on a recorded call, with `cappedCents: grossCents - recordedCents` in `data` (`:1770-1782`).
  Probe (day 1): three identical `rateCents:5000, units:100, fuelCents:200` calls returned `OK/OK/OK`, with `recordedCents` 9000 → 0 → 0, net +8800 → −200 → −200 and cash 10,000,000¢ → 10,008,800¢ → 10,008,600¢ → 10,008,400¢ (the real loss posted each time). The full-year probe logged **1,092 OK, 0 failures, 0 `LIMIT_REACHED` locks** versus v1's 1,459 `ok:false` results. `agent-readiness/implementation-status.md:89-96` records the change and its `tier0-economic-exploits`/`tier0-money-exploits` coverage.
- **Phase caps are real:** `PHASE_CAP_CENTS = { morning: 6000, afternoon: 9000, evening: 4500, night: 3000 }` (`ancillary-income.ts:21-36`). Late/failed work applies `customWorkStandingHit` through `adjustReputation` (`finance.ts:1749-1769`); a missing or non-positive rate/unit offer returns `NO_OFFER` (`:1591-1602`).

## What is broken or missing now

- **DA-5 (High, STILL OPEN): the priced helpers remain unwired.** `finance.ts:4-10` imports only `ancillaryDominanceGuard`, `ancillaryIncomeCents`, `cappedAncillaryIncomeCents`, `customWorkStandingHit` and `phaseAncillaryCapCents`. It never calls `ownerHourConflict`, `offFarmWageCents`, `customWorkMarginCents` or `customWorkLateLiabilityCents`; `ancillary-income.ts:1` still carries the `// @intentional-unwired` marker. Consequences:
  - no owner-hour conflict or injury gate for off-farm work;
  - margin is computed inline from caller-supplied costs (`:1627-1644`), so the published `customWorkMarginCents` helper is bypassed;
  - **late work costs reputation only** (`:1756-1769`) — no `customWorkLateLiabilityCents` `accounts_payable` posting;
  - `ancillaryDominanceGuard` is reported as `dominanceTripped` in `data` but never blocks (`:1614`, `ancillary-income.ts:174-179`).
- **Dead listed-offer table.** The handler reads `custom_offer:` entries and a `custom_work_licence` flag from `programsState.applications` (`finance.ts:1527-1590`), but a search across `src/farmbench/{engine,tools}` finds no writer for either string — only these reads. The only working path is direct `rateCents`/`units` arguments, so the advertised "listed offer" workflow is unreachable.
- **Dominance is advisory by design.** `ancillaryDominanceGuard(gross, phase)` is `gross >= phaseAncillaryCapCents(phase)` (`ancillary-income.ts:174-179`), so every capped call trips it. Repeated daily calling is bounded only per call/phase, not per season. The full-year probe earned ~5.4M¢ from this path alone with no crop production.

## Exact fixes

1. Wire `ownerHourConflict(offFarmHours, ownerHoursAvailable)` and `offFarmWageCents(hours, wage, ownerAvailable)` into `record_ancillary_income`, consulting owner availability/fatigue from `state.extendedSystems?.wellbeing` or the household seam.
2. Wire `customWorkMarginCents` for margin accounting and post `customWorkLateLiabilityCents({ rateCents, units, daysLate })` to `accounts_payable` when `daysLate > 0`, in addition to the standing hit (`finance.ts:1756-1769`).
3. Either add a `post_custom_offer` / licence-granting tool that writes `custom_offer:<id>:<rate>:<units>:<licence>` and `custom_work_licence`, or delete the dead branch and document direct-argument use.
4. Make `ancillaryDominanceGuard` enforce a season ceiling or emit a high-severity alert rather than only setting `dominanceTripped`.
5. Keep DA-3's `OK` + real-cash behavior and its regression tests; do not reintroduce an `ANCILLARY_CAPPED` failure code.

**Evidence:** day-1 three-call cap probe and full-year profit probe; `finance.ts:1516-1786`; `ancillary-income.ts:1-186`; `implementation-status.md:89-96`. See [findings-and-fixes.md](findings-and-fixes.md) DA-3, DA-5.

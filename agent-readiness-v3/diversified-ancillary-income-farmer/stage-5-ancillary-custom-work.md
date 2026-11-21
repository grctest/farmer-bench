# Stage 5 — Ancillary and custom work

**Question:** can an agent record capped off-farm/custom-work income with real cash, owner-hour conflicts, a dominance guard, priced margin and late liability? Intent: `lat.md/enterprise-economics.md#Enterprise economics#Ancillary income` — "capped income with owner-hour conflicts", "a capped or loss-making job still posts the real cash movement and returns `OK`".

## What works now

- `record_ancillary_income` is registered (`src/farmbench/tools/registry/finance.ts:1809-2171`, phase `M/A/E`, action `record_ancillary`). **DA-3 remains FIXED:** the per-phase cap is enforced cumulatively via `recordedThisPhaseCents`/`remainingCap` (`:1934-1948`), capped or loss-making jobs still post real cash (`:2025-2103`), and the handler always returns `code: 'OK'` with `cappedCents`, `dominanceTripped` and `dominanceBlocked` in data (`:2008-2023, 2152-2168`). Full-year seed-1 probe: 1,095 `OK` ancillary calls, 0 false failures, 0 3-strike locks.
- **DA-5 FIXED — all priced helpers wired:** `finance.ts:4-12` now imports `ownerHourConflict`, `offFarmWageCents`, `customWorkMarginCents`, `customWorkLateLiabilityCents` (plus the previously wired helpers) from `src/farmbench/engine/ancillary-income.ts`:
  - `ownerHourConflict(ownerHours, ownerHoursAvailable)` against owner availability from `state.extendedSystems?.ownerInjury?.unavailable` (`:1901-1918`);
  - `offFarmWageCents(offFarmHours, wageCentsPerHour, ownerAvailable)` (`:1919-1923`);
  - `customWorkMarginCents({...})` for net margin (`:1999-2006`);
  - `customWorkLateLiabilityCents({rateCents, units, daysLate})` (`:1995-1998`), posted as a `losses` debit in the balanced ledger entry (`:2088-2096`) and reducing cash through `netCents` — a real monetary consequence, not reputation-only.
  - Late/failed work still calls `adjustReputation` (`:2142-2151`) and now requires a real neighbour id (`UNKNOWN_NEIGHBOUR`, `:1977-1994`).
- **DA-5 fixed — offer table reachable:** `post_custom_offer` (`finance.ts:1756-1808`) writes `custom_offer:<id>:<rate>:<units>:<licence>` and optionally `custom_work_licence` into `programsState.applications`; `record_ancillary_income` reads those entries (`:1820-1883`) and returns `NO_OFFER` / `LICENCE_REQUIRED` when a listed offer does not match. Probe: `post_custom_offer` OK, then a matching `record_ancillary_income` returns `OK` with `recordedCents: 9000` (afternoon cap) and `cappedCents: 11000`.
- **DA-5 fixed — dominance guard actionable:** `ancillaryDominanceGuard` (`src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard`, `:174-179`) now sets `dominanceTripped`, blocks further earnings once the cap is exhausted (`dominanceBlocked`, `finance.ts:1944-1948`), and emits a high-severity `NOTICE-ANCILLARY-DOMINANCE-*` notice (`:2111-2128`).

## What is broken or missing now

- **NEW-2 (Low):** `src/farmbench/engine/ancillary-income.ts:1` still reads `// @intentional-unwired: gross math is shared with record_ancillary_income; other helpers in this module are public API only.` That marker is now stale — all named helpers are wired in `finance.ts`. It can mislead future agents/tests into treating the helpers as dead.
- Once **any** `custom_offer:` entry exists, every `record_ancillary_income` call must supply a matching `offerId` or it returns `NO_OFFER` (`finance.ts:1833-1869`), even for direct-argument work that previously settled. This is a deliberate tightening but narrows a formerly working path; an agent that posts one offer must post offers for all its custom work.
- `marginCents` is computed as `customWorkMarginCents({rateCents: 1, units: recordedCents, ...costs})` (`finance.ts:1999-2006`) — a substitute identity (`recordedCents - costs`) rather than the job's real rate/units. It yields the correct number for the capped amount but obscures the documented "rate x units minus costs" meaning.

## Exact fixes

- Remove or update the stale `@intentional-unwired` comment at `src/farmbench/engine/ancillary-income.ts:1` to describe the now-wired helpers.
- Allow direct-argument settlement alongside listed offers (e.g. only enforce `NO_OFFER` when the caller supplies an `offerId` that fails to match) so posting one offer does not disable other work.
- Compute margin with the actual `rateCents`/`units` and cap the revenue side separately, documenting the capped-margin semantics in `lat.md/enterprise-economics.md#Enterprise economics#Ancillary income`.

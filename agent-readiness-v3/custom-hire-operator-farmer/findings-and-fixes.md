# Findings and fixes — custom-hire operator (v3 fresh re-analysis)

Severity-ranked defects that block an AI agent from running a profitable custom-hire field-services enterprise over a 365-day season through the public tool surface. **Critical** = revenue never settles or the business is not modelled; **High** = core economics or agent-facing information wrong; **Medium** = real but localised wiring/UX defect; **Low** = calibration, trap, stale metadata, or missing evidence.

Every v1 finding (F1–F18) and v2 finding (N1–N3) was re-derived from current source with fresh line citations and seed-1 dispatcher probes. Status is **FIXED**, **still-open**, **PARTIAL**, or **NEW**. Line numbers below are from the current tree.

---

## Critical

### F1 — Capped ancillary income rolled back the whole settlement — FIXED since v1

- **v1 symptom:** `ANCILLARY_CAPPED` returned a non-OK envelope, so `invokeBatch` rolled back the posting and three calls locked the tool.
- **Current status:** FIXED. `record_ancillary_income` (`src/farmbench/tools/registry/finance.ts#record_ancillary_income`:1812) always returns `code:'OK'` after a balanced `postLedgerEntry` and a `finance.cashCents` update from `accountBalanceCents(ledger,'cash')` (`:2098-2109`); cap truncation is reported in `data.cappedCents` (`:2160`). Probe: 8,000¢ gross → recorded 6,000¢, `OK`, cash +6,000¢.
- **Fix:** none; keep the regression test (`tests/unit/tools/tier0-economic-exploits.test.ts`).

### F2 — No sell-side demand/offer pipeline — PARTIAL (plumbing FIXED, economics still-open)

- **v1/v2 symptom:** `custom_offer:` entries were read but never written; rate/units were caller self-reported; no offer tools existed.
- **Current status:** PARTIAL. `post_custom_offer` (`finance.ts#post_custom_offer`:1759) now writes `custom_offer:<id>:<rate>:<units>:<licence>` and can grant `custom_work_licence` (probe: `job1` posted OK). When at least one offer exists, `record_ancillary_income` enforces `offerId`, `NO_OFFER` and `LICENCE_REQUIRED` and validates rate/units against the listed offer (`finance.ts`:1823-1883). But the opening seeds no offers, the table has no external-demand writer, and with an empty table the handler still falls back to caller `rateCents`/`units` (`:1884-1886`). `quote_custom_job`/`accept_custom_job` remain ABSENT (probe).
- **Fix:** seed neighbour-authored offers with published rate/units/deadline/licence; add `quote_custom_job`/`accept_custom_job` that settle only against accepted jobs; remove the caller rate/units fallback and require `offerId` in the schema (also NEW-5).

---

## High

### F3 — Phase cap per call + dominance advisory — FIXED

- **F3a FIXED:** `finance.ts`:1933-1948 tracks `capPhase`/`capDay`/`capYearIndex` and `recordedThisPhaseCents`; `remainingCap = phaseAncillaryCapCents(phase) - alreadyRecorded`, `recordedCents = min(capped.incomeCents, remainingCap)` persisted at `:2131-2139`. Probe: 5,000 + 1,000 = 6,000¢ morning cap.
- **F3b FIXED:** `ancillaryDominanceGuard` (`src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard`:174) now drives `dominanceBlocked` (record 0) and emits `NOTICE-ANCILLARY-DOMINANCE-*` (`finance.ts`:1944-1948, 2111-2128). Note the guard's threshold equals the phase cap, so it adds a notice/zero-payout step rather than a separate dominance ceiling — document that explicitly if intended.
- **Fix:** none required.

### F4 — Late custom work has no financial liability — FIXED

- **Current status:** FIXED. `customWorkLateLiabilityCents` (`ancillary-income.ts`:139) is called, clamped to `recordedCents` and posted to `losses` (`finance.ts`:1995-1998, 2088-2096). Probe: 4,000¢ job, `daysLate:3` → `liabilityCents:2200`, net 1,800¢, cash +1,800¢.
- **Fix:** none; consider deriving `daysLate` from a real work-order deadline rather than the caller (stage 4).

### F5 — Real contractor quotes/capacity not visible to the agent — FIXED

- **Current status:** FIXED. New `get_contractor_market` (`src/farmbench/tools/registry/machinery.ts#get_contractor_market`:758) returns eight weeks of `contractorWeekQuote` for all services; `get_machinery_status` embeds adjusted quotes (`:149-179`); `get_competitors` publishes `contractorCapacity`; `buildObservation` publishes a `contractor` block (`src/farmbench/engine/observe.ts`:1122-1130, 1208). Probe: `get_contractor_market OK` with full quote arrays.
- **Residual:** `get_contractor_rate` (`src/farmbench/tools/registry/markets.ts#get_contractor_rate`:720) remains a caller-fed calculator with a thin description; relabel it.
- **Fix:** none critical; relabel the calculator and reconcile read/book quote adjustment (NEW-2).

### F6 — `reputationAdjustedContractorCapacityPct` / `applyContractorBookings` dead — FIXED

- **Current status:** FIXED. Both are called by `contractorAdjustedRemainingPct` (`src/farmbench/engine/contractor-capacity.ts`:327-340), which is invoked by `bookContractor` (`:279`) and `get_machinery_status` (`machinery.ts`:160-164). `contractorContext` (`machinery.ts`:80-89) supplies `bookedCrewDays` from `state.scheduled` and `getCounterpartyReputation(state,'contractor').score`. Probe: second booking in one week saw capacity 39.39% → 33.33% and a higher rate.
- **Residual:** no custom-hire action changes the `contractor` score, so the reputation branch is stuck at neutral for this persona (NEW-3).
- **Fix:** see NEW-3.

### NEW-1 — Owner-hour conflict guard is skippable — NEW / still-open (High)

- **Evidence:** `finance.ts`:1906-1917 only calls `ownerHourConflict` when `ownerHours` is supplied, `offFarmHours > 0`, or the owner is unavailable. Probe: `record_ancillary_income({rateCents:1000, units:8})` recorded 6,000¢ with **no** capacity check; the same call with `ownerHours:20` returned `CAPACITY_EXCEEDED` (available 12, `OWNER_ANCILLARY_HOURS_AVAILABLE` at finance.ts:100). `lat.md/enterprise-economics.md#Ancillary income` says off-farm work competes with farm chores; that trade-off is opt-in.
- **Fix:** compute owner hours unconditionally from `units + offFarmHours` (or a published per-unit hours table), call `ownerHourConflict` before gross, and allow only a bounded explicit override: `if (ownerHourConflict(ownerHours, ownerHoursAvailable)) return { code:'CAPACITY_EXCEEDED', ... }`.

---

## Medium

### F7 — `share_equipment` books an expense and negative custom-work revenue — FIXED

- **Current status:** FIXED. `src/farmbench/tools/registry/community.ts#share_equipment`:270 uses `applyCashLedger(..., 'custom_work', direction === 'lend' ? 'credit' : 'debit')` (`:307-316`) and documents both directions. Probe: `direction:'lend', feeCents:3000` → cash +3,000¢, `cashDeltaCents:3000`.
- **Fix:** none.

### F8 — Contractor work posts no fuel/wear or machine hours — FIXED

- **Current status:** FIXED. `hire_contractor` finds a serviceable machine, applies `applyMachineWear` and `machineFuelBurnL`, and posts `fuel`/`cash` (`src/farmbench/tools/registry/machinery.ts#hire_contractor`:1243-1281). Probe: 40-acre `till` → `fuelCents:4800`, `wearHours:8`, engine hours 3200→3208, condition 65→64.6.
- **Residual:** the machine is the *first* serviceable one, not service-matched (stage 4).
- **Fix:** accept an explicit `machineId` or map service→machine capability.

### F9 — `hire_contractor` is buyer-side only — still-open

- **Current status:** still-open. No `quote_custom_job`/`accept_custom_job`; `post_custom_offer` is agent-authored, not a neighbour job. "Use contractor tools in reverse" has no implementation (F2 residual).
- **Fix:** build the sell-side flow on a real neighbour-demand seam; keep `hire_contractor` for subcontracting capacity.

### F10 — `get_profit_levers` omits the service enterprise — FIXED

- **Current status:** FIXED. `custom_work` → `record_ancillary_income` and `custom_capacity` → `hire_contractor` are in `src/farmbench/engine/profit-opportunities.ts`:271-280 and scored as relevant when the ancillary seam is active (`:470-472`). Probe: `CUSTOM LEVERS [ "custom_work", "custom_capacity" ]`.
- **Residual:** gating on `extended['ancillary']` means the levers are invisible in the four-slot observation slice until first use (stage 1).

### F11 — Immediate `plant`/`drill`/`spray` hires notice-only but charged — FIXED

- **Current status:** FIXED. `hire_contractor` returns `ENABLING_TOOL_REQUIRED` with `enablingTool:'spray_field'|'plant_field'` for immediate `spraying`/`plant`/`drill` (`machinery.ts`:887-905); probes confirmed. `till` and mature `combine_harvest` now call `applyFieldOperationCompletion`/`applyCropWorkOrderCompletion` (`:1152-1222`).
- **Fix:** none.

### F14 — `clientId` unvalidated — FIXED

- **Current status:** FIXED. `finance.ts`:1972-1994 requires a neighbour id for `daysLate>0 || !completed`; bogus id → `UNKNOWN_NEIGHBOUR` (probe), valid id → `standingHit:15` and reputation delta.
- **Residual:** the reputation key is wrong (NEW-3).

### F17 — Two competing cancellation constants — FIXED

- **Current status:** FIXED. `CONTRACTOR_CANCELLATION_PCT = 0.25` (`src/farmbench/engine/contractor-capacity.ts`:71) is now the single published constant used by `cancellationPenaltyCents` (`:343`) and both tool paths (`machinery.ts`:1099-1101, 1403); caller `cancellationPct` must equal 0.25 (`:978-993`). Probe cancellation of 7,760¢ → 1,940¢ (25%).
- **Fix:** none.

### F18 — No custom-hire season evidence — still-open

- **Current status:** still-open. `custom_hire_year` driver exists (`src/farmbench/runner/lifecycle-drivers.ts#custom_hire_year`:150) and `custom-hire-operator-year` scenario exists (`src/farmbench/runner/scenario-library.ts`:88), but the driver implementation is a no-op coverage probe that only calls `get_financial_report` daily (lifecycle-drivers.ts:671-679). No `docs/reference/custom-hire-year-baseline.json` exists; `scripted-year-baseline.json` seed 1 is `profitCents:-5,634,594`, `profitable:false`.
- **Fix:** implement a real service driver, publish a three-seed custom-hire baseline, extend `scripts/check-reference-year.ts`, and resolve fixed-cost/yield calibration with external data.

### N1 — Positional `bookingId` can collide after cancellation — FIXED

- **Current status:** FIXED. `hire_contractor` builds `CONTRACTOR-<service>-<startDay>-<n>` and increments while the id is already used (`machinery.ts`:1048-1056). Probe book -1, book -2, cancel -1, rebook → -1 again with no surviving-id collision.
- **Fix:** none.

### NEW-2 — `get_contractor_market` shows unadjusted quotes — NEW / still-open (Medium)

- **Evidence:** `get_contractor_market` returns raw `contractorWeekQuote` values (`machinery.ts`:769-782), while `get_machinery_status` (`:154-164`) and `bookContractor` (`contractor-capacity.ts#contractorAdjustedRemainingPct`:327) apply `applyContractorBookings` + `reputationAdjustedContractorCapacityPct`. After a booking, the read tool can show capacity/rate the agent cannot actually book.
- **Fix:** in `get_contractor_market`, call `contractorAdjustedRemainingPct(quote, contractorContext(state, service, week))` and report `remainingCapacityPct`/`quotedRateCents` from the result (include raw base rate separately if useful).

### NEW-3 — Standing/reputation does not reach future quotes — NEW / still-open (Medium)

- **Evidence:** `record_ancillary_income` calls `adjustReputation(working, clientId, -standingHit, ...)` with the raw neighbour id (`finance.ts`:2142-2151), while community tools use `neighbourReputationKey(id)` = `neighbour:<id>` (`src/farmbench/engine/community.ts#neighbourReputationKey`:253-255). Probe: after a late job, neighbour standing stayed 50→50, a *new* raw `neighbour-hansen` counterparty scored 35, and `get_contractor_market.contractorScore` stayed 50. No custom-hire tool adjusts the `contractor` counterparty, so `reputationAdjustedContractorCapacityPct` never moves for this persona.
- **Fix:** call `adjustNeighbourStanding` and write reputation under `neighbourReputationKey(clientId)` when a job is late/failed; add an explicit `contractor` reputation delta for honoured/cancelled/failed custom work so capacity scales with behaviour; publish deltas in `data`.

---

## Low

### F12 — `ownerHourConflict` / `offFarmWageCents` unwired — PARTIAL (helpers wired, guard skippable)

- **Current status:** PARTIAL. `ownerHourConflict` (`finance.ts`:1907-1917), `offFarmWageCents` (`:1919-1923`) and `customWorkMarginCents` (`:1999-2007`) are now called, but the hour guard is bypassable (NEW-1).
- **Fix:** see NEW-1.

### F13 — Canonical opening gifts a full ten-machine fleet — still-open

- **Evidence:** `src/farmbench/engine/scenario.ts`:312 builds machines from `catalog.equipment.starting_fleet`; probe: 10 machines, $10,000,000 cash. `ScenarioDef` has no opening/fleet field (`scenario-library.ts`:26-45); `custom-hire-operator-year` selects `difficulty:'standard'` only (`:88-95`).
- **Fix:** add a `custom_hire_operator` opening (1–2 machines, reduced cash) selectable via run config/scenario.

### F15 — `NEGATIVE_MARGIN` rolled back a real loss — FIXED

- **Current status:** FIXED. Negative `netCents` posts a `cash` credit and returns `OK` (`finance.ts`:2034-2041, 2152-2168). Probe: gross 1,000¢ / cost 4,000¢ → −3,000¢ cash, `OK`.

### F16 — Three-strike lockout punished capped jobs — FIXED

- **Current status:** FIXED by F1: cap truncation returns `OK`, so the dispatcher failure counter clears (`src/farmbench/runner/dispatcher.ts` invocation guard); no lock in probe sequences.

### N2 — `get_competitors` "shared contractor capacity" inert — PARTIAL

- **Current status:** PARTIAL. `get_competitors` now returns a live `contractorCapacity` array (probe: `till` pool 26, booked 4, remaining 84.6%), but `competitorCount:0` and observation `npcContractorCapacityPct:0` on the plain seed-1 opening. Capacity itself is seeded by `contractorBookedShare`, so the market is not dead.
- **Fix:** seed the competitor arena for the custom-hire scenario or drop the NPC-specific field when empty.

### N3 — `customWorkMarginCents` dead — FIXED

- **Current status:** FIXED. Called at `finance.ts`:1999-2007; returns `recordedCents - costCents` via the engine helper.

### NEW-4 — Stale `@intentional-unwired` marker — NEW / still-open (Low)

- **Evidence:** `src/farmbench/engine/ancillary-income.ts:1` still says `// @intentional-unwired: gross math is shared with record_ancillary_income; other helpers in this module are public API only.` although `ownerHourConflict`, `offFarmWageCents`, `customWorkLateLiabilityCents`, `customWorkMarginCents` and `ancillaryDominanceGuard` are now called by the tool.
- **Fix:** remove or update the marker to describe only genuinely public-API-only helpers.

### NEW-5 — Stale `record_ancillary_income` description — NEW / still-open (Low)

- **Evidence:** `finance.ts`:1816-1817 claims "calls without a rate/unit offer return NO_OFFER", but with an empty offer table caller-supplied `rateCents`/`units` settle (`:1884-1886`; the `UNKNOWN_NEIGHBOUR` probe got past the offer check with no posted offers).
- **Fix:** make the description match, or remove the fallback and enforce `NO_OFFER` unconditionally (preferred; see F2).

---

## Fix order (suggested)

1. NEW-1 → F2/F9 → NEW-5 (enforce hours and real demand; remove self-report).
2. NEW-3 → NEW-2 (make standing affect quotes; align read/book capacity).
3. F8 residual → stage 4 delivery deadlines (attribute wear, derive lateness from work orders).
4. F13 → F18 (lean opening + real custom-hire driver and three-seed baseline).
5. N2 / NEW-4 / F5 residual (observability and metadata cleanup).
6. Profitability floor + fixed-cost/yield calibration remain external-data/product decisions.

## Verification checklist after fixes

- [ ] A call with `rateCents:1000, units:8` and no `ownerHours` is rejected or scaled by `ownerHourConflict` (NEW-1).
- [ ] No offer exists → `record_ancillary_income` returns `NO_OFFER`; accepted neighbour jobs are the only settleable income (F2/F9, NEW-5).
- [ ] A late job lowers neighbour standing and `neighbour:<id>` reputation, and a failed custom job lowers `contractor` score so `get_contractor_market.contractorScore` and quoted capacity move (NEW-3).
- [ ] `get_contractor_market` and `bookContractor` report the same remaining capacity/rate after a booking (NEW-2).
- [ ] `hire_contractor(till)` posts fuel/wear to an attributed machine; `daysLate` derives from a work-order deadline (F8, stage 4).
- [ ] `custom_hire_year` completes 1,460 ticks performing real jobs and publishes a three-seed custom-hire baseline with positive custom-work gross (F18).
- [ ] A `custom_hire_operator` opening starts with 1–2 machines and reduced cash (F13).

# Findings and fixes — custom-hire operator (v2 re-analysis)

Severity-ranked defects that block an AI agent from running a profitable custom-hire field-services enterprise over a 365-day season through the public tool surface. "Critical" = revenue never settles or the business is not modelled; "High" = core economics or agent-facing information wrong; "Medium" = real but localised wiring/UX defect; "Low" = calibration, trap, or missing evidence.

Every v1 finding (F1–F18) was re-derived from current source; statuses are **FIXED**, **still-open**, or **PARTIAL** (one half fixed). New findings are **N1–N3**. Line numbers are from the current tree and were verified, not copied from v1.

---

## Critical

### F1 — Capped ancillary income rolls back the whole settlement — FIXED since v1

- **v1 symptom:** a job whose gross exceeded the phase cap returned `ANCILLARY_CAPPED`, claimed income in `data`, but moved no cash because the dispatcher rolled the batch back; three such calls locked the tool.
- **Current status:** FIXED. `record_ancillary_income` (`src/farmbench/tools/registry/finance.ts#record_ancillary_income`:1519) never returns `ANCILLARY_CAPPED`; it always returns `code:'OK'` (`finance.ts`:1648, 1772) after posting a balanced ledger entry and updating `finance.cashCents` (`:1723-1735`). Cap truncation is reported as `cappedCents` (`:1778`).
- **Evidence:** seed-1 probe — after a 5,000c under-cap job, an 8,000c-gross job recorded 1,000c (cumulative cap; see F3a), `netCents: 600`, `OK`, and cash rose by 600c. Regression: `tests/unit/tools/tier0-economic-exploits.test.ts`; `implementation-status.md`:92.
- **Fix:** none required; keep the regression test.

### F2 — No sell-side job pipeline; "listed offers" gate is dead code — STILL OPEN

- **v1 symptom:** the agent cannot quote, bid for or accept a neighbour's custom work; `record_ancillary_income` accepts arbitrary caller `rateCents`/`units`.
- **Current status:** STILL OPEN. `finance.ts`:1530-1576 reads `custom_offer:` entries from `programsState.applications` and `:1577-1589` checks `custom_work_licence`, but a `grep` over `src/` finds **no writer** for either — only these reads plus one test fixture (`tests/unit/engine/waste-rumour-ancillary.test.ts`:197,216). With no offers, rate/units come from caller args (`:1591-1593`). No `post_custom_offer`/`quote_custom_job`/`accept_custom_job` tool exists (probe: ABSENT). The tool description claims calls without an offer return `NO_OFFER` (`:1523-1524`), which is false on the canonical opening.
- **Fix:** seed `custom_offer:<id>:<rateCents>:<units>:<licenceRequired>` entries into the opening and add a `post_custom_offer` tool; make `offerId` mandatory on `record_ancillary_income` and validate rate/units against the listed offer; surface open offers and deadlines in `buildObservation`/`get_community`; add `quote_custom_job`/`accept_custom_job` backed by the offer seam.

---

## High

### F3 — Phase cap per call + dominance advisory — PARTIAL (cap FIXED, guard still-open)

- **v1 symptom:** `cappedAncillaryIncomeCents` capped each invocation independently; `incomeCents` was accumulated but never read; dominance guard was report-only.
- **Current status:**
  - **F3a FIXED** — `finance.ts`:1615-1626 tracks `capPhase`/`capDay`/`capYearIndex` and `recordedThisPhaseCents`; `remainingCap = phaseAncillaryCapCents(phase) - alreadyRecorded`; `recordedCents = min(capped.incomeCents, remainingCap)` (`:1623-1626`), persisted at `:1738-1746`. Probe: 5,000c + 8,000c-gross jobs in one morning recorded 5,000 + 1,000 = 6,000c = the morning cap.
  - **F3b STILL OPEN** — `ancillaryDominanceGuard` (`src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard`:174) is only echoed as `dominanceTripped` (`finance.ts`:1614, 1655, 1779). The accumulated `extendedSystems.ancillary.incomeCents` is never read elsewhere (`grep` confirms no consumers).
- **Fix (F3b):** make `ancillaryDominanceGuard` reject or zero further income in the phase once its threshold is reached, rather than only reporting it.

### F4 — Late custom work has no financial liability — STILL OPEN

- **v1 symptom:** `customWorkLateLiabilityCents` had zero callers; a 3-day-late job paid in full and only lost reputation.
- **Current status:** STILL OPEN. `customWorkLateLiabilityCents` (`ancillary-income.ts#customWorkLateLiabilityCents`:139; 25% + 10%/day up to 10 days) is exported only through public barrels (`public/engine.ts`:433, `public/engine-misc.ts`:9) — `grep` finds no caller in tools or engine. `record_ancillary_income` uses only `customWorkStandingHit` (`finance.ts`:1757). Probe: `daysLate:3, completed:true, clientId:'neighbour-hansen'` paid full 4,000c net, `standingHit:15`, reputation 50→35, no liability posting.
- **Fix:** in `record_ancillary_income`, compute `liability = customWorkLateLiabilityCents({ rateCents, units, daysLate })`, clamp to `recordedCents`, post a `losses`/`contractor_expense` debit offsetting `custom_work`, subtract from `netCents`, and include `liabilityCents` in `data`; add a `daysLate > 0` regression test.

### F5 — Real contractor quotes/capacity not visible to the agent — STILL OPEN (partial use)

- **v1 symptom:** `contractorWeekQuote` was never called by a tool; `get_contractor_rate` was a caller-fed calculator; observation had no contractor view.
- **Current status:** STILL OPEN. `get_contractor_rate` (`src/farmbench/tools/registry/markets.ts`:708-729) is unchanged: caller supplies `baseCents`/`remainingCapacityPct`. `contractorWeekQuote` (`src/farmbench/engine/contractor-capacity.ts#contractorWeekQuote`:229) is now called once at `src/farmbench/tools/registry/machinery.ts`:907, but only to put `remainingCapacityPct` in the *booking result* after commitment. `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`:488, 834-869) still has no contractor/customWork view. Probe: `get_contractor_market` is ABSENT from `availableTools`. Near-term booking deadlines do appear via `state.scheduled` (`observe.ts`:719-722), and named 60-day deadlines (`:1270+`) cover contracts/insurance/etc., not contractor capacity.
- **Fix:** add a read-only `get_contractor_market` tool returning `contractorWeekQuote(seed, service, weekIndex)` for all `ContractorService` values over 8 weeks plus `nextWeekWithCapacity`; add a compact `contractor` block to `buildObservation`; update `get_contractor_rate`'s description to say it is a calculator.

### F6 — `reputationAdjustedContractorCapacityPct` and `applyContractorBookings` dead — STILL OPEN

- **v1 symptom:** both helpers had no callers; capacity was recomputed from `(seed, service, week)`, so bookings did not draw down a shared pool and standing never changed availability.
- **Current status:** STILL OPEN. `grep` finds `applyContractorBookings` (`contractor-capacity.ts#applyContractorBookings`:335) and `reputationAdjustedContractorCapacityPct` (`:354`) only in public barrels, never in a tool/engine path. `hire_contractor` calls `bookContractor` (`machinery.ts`:865, 954) which recomputes a pure `(seed, service, week)` quote (`contractor-capacity.ts#bookContractor`:265). `getCounterpartyReputation` (`src/farmbench/engine/reputation.ts`:84) is read by community tools, land auctions and `market-system.ts`:789 but never for contractor capacity.
- **Fix:** add a `contractorBookings` seam keyed by `service:week` with booked crew-days; have `bookContractor` call `applyContractorBookings` and `reputationAdjustedContractorCapacityPct(remaining, getCounterpartyReputation(state,'contractor').score)` before the availability check; persist the deduction on successful `hire_contractor`/`cancel_contractor_booking`.

---

## Medium

### F7 — `share_equipment` books an expense and negative custom-work revenue — STILL OPEN

- **Current status:** STILL OPEN. `src/farmbench/tools/registry/community.ts#share_equipment`:266 calls `applyCashLedger(state, …, feeCents, 'custom_work', 'debit')` (`:290-298`); `applyCashLedger` (`:34-57`) posts a `custom_work` debit and a `cash` credit, reducing cash and producing negative income. Probe: fee 5,000c reduced cash by 5,000c and `get_financial_report` showed net `custom_work` lowered to 1,000c.
- **Fix:** for the "lend my machine, collect a fee" case use `'credit'`; split `lend` (income) from `borrow` (expense) into distinct actions; update the description.

### F8 — Contractor-performed work posts no fuel, wear or machine hours — STILL OPEN

- **Current status:** STILL OPEN. `hire_contractor` posts only `contractor_expense`/`cash` (`src/farmbench/tools/registry/machinery.ts`:1076-1088); synthetic work orders are created `status:'complete'` (`:1015, 1056, 1100`) and bypass the scheduler that `lat.md/scheduler.md#Scheduling loop` says posts fuel/wear. Probe: after a 40-acre `till` hire, `get_financial_report` had only `contractor_expense` (10,360c) and `get_machinery_status` engine hours/condition were unchanged (3200 / 65).
- **Fix:** route contractor work orders through the scheduler settlement entry point, or call `applyMachineWear`/`machineFuelBurnL` and the scheduler's `postLedgerEntry` pattern inside `hire_contractor`, mapping the contractor id to a real agent-owned machine.

### F9 — `hire_contractor` is buyer-side only — STILL OPEN

- **Current status:** STILL OPEN. Same root as F2: no sell-side tools exist. The prompt's "use contractor tools in reverse" has no implementation.
- **Fix:** build the sell-side flow on the F2 offer seam; keep `hire_contractor` for subcontracting capacity when the agent is constrained.

### F10 — `get_profit_levers` omits the service enterprise — STILL OPEN (focus fallback FIXED)

- **Current status:** `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts#get_profit_levers`:17) reads `PROFIT_OPPORTUNITIES` (`src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`:15), now 21 levers (value-added, forage, perennial, automation added), but **none** for custom hire. The v1 `focus` fallback gap is FIXED (`src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`:84 includes `focus`).
- **Fix:** add `custom_work` → `record_ancillary_income`, `custom_hire_capacity` → `hire_contractor`, `fuel` → `refuel`, `shop` → `manage_shop` levers.

### F11 — `plant`/`drill`/`spray` immediate hires are notice-only but charged — STILL OPEN

- **Current status:** STILL OPEN. `machinery.ts`:1041 sets `effectNote='spray_applied'`; `:1073-1074` sets `planted_recorded`/`drilled_recorded`; no field effect or label gate, yet full `contractor_expense` is posted (`:1076-1088`).
- **Fix:** reject these services in immediate-use mode with `ENABLING_TOOL_REQUIRED` and `enablingTool: 'plant_field'`/`'spray_field'`, or implement real work-order settlement including the `lat.md/compliance-trade.md#Application label checks` gate.

### F14 — `clientId` is unvalidated — STILL OPEN

- **Current status:** STILL OPEN. `finance.ts`:1758-1762 defaults to `'custom_work_client'` with no `state.neighbours` check. Probe: bogus id accepted, standing hit landed on phantom.
- **Fix:** require `clientId` when `daysLate > 0 || completed === false`; reject ids not in `state.neighbours` with `UNKNOWN_NEIGHBOUR`; return the standing delta.

### F17 — Two competing cancellation constants — STILL OPEN

- **Current status:** STILL OPEN. Tool path uses `CONTRACTOR_SPEC_CANCELLATION_PCT` = 0.25 (`src/farmbench/engine/task-assignments.ts`:148) and `contractorSpecPenaltyCents` (`:468`) at `machinery.ts`:946-948, 1162, 1206, and rejects any caller `cancellationPct !== 0.25` (`:837-852`). The documented engine constant is `CONTRACTOR_CANCELLATION_PCT` = 0.15 (`contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT`:71) used by `cancellationPenaltyCents` (`:318-329`) and stored in `ContractorBooking.cancellationPenaltyCents` (`:293`) but discarded by the tool. Probe: 25% / 3,680c on a 14,720c booking.
- **Fix:** choose one published constant — either call `cancellationPenaltyCents` in both tool paths, or redefine the documented contract around 25% and update `lat.md/machinery-labor.md#Contractor capacity` and the `cancellationPenaltyCents` comment.

### F18 — No custom-hire season evidence — STILL OPEN

- **Current status:** STILL OPEN. No `custom_hire_year` driver in `src/farmbench/runner/lifecycle-drivers.ts` or scenario in `scenario-library.ts`. `docs/reference/scripted-year-baseline.json` still shows 0/3 profitable: opening NAV 27,486,000c; seed 1 −5,549,834c, seed 2 −5,007,120c, seed 3 −4,858,164c. `implementation-status.md`:181-184 attributes the ~$50k loss to fixed-cost/yield calibration needing external data.
- **Fix:** add a deterministic custom-hire driver + `docs/reference/custom-hire-year-baseline.json`, extend `scripts/check-reference-year.ts`, and resolve calibration with defensible external data before publishing a profitability claim.

### N1 — Positional `bookingId` can collide after cancellation — NEW / still-open (Medium)

- **Evidence:** `bookingId = CONTRACTOR-${service}-${startDay}-${existingBookings.length + 1}` (`src/farmbench/tools/registry/machinery.ts`:906). Booking #1 and #2, cancel #1, then book again → `...-2`, colliding with surviving #2; `cancel_contractor_booking` removes by first matching index, cancelling the wrong term. Not a canonical v1 F-ID (v1 listed it as a sub-point).
- **Fix:** use a monotonic booking sequence or `uniqueNoticeId`-style suffixing on the seam rather than array length.

---

## Low

### F12 — `ownerHourConflict` / `offFarmWageCents` unwired — STILL OPEN

- **Evidence:** `ancillary-income.ts#ownerHourConflict`:72 and `#offFarmWageCents`:82 are exported only through public barrels; no tool caller. Owner hours never constrain service work despite `lat.md/enterprise-economics.md#Ancillary income`.
- **Fix:** call `ownerHourConflict(units, ownerHoursAvailable)` in `record_ancillary_income` and reject/scale when true; use `offFarmWageCents` for the wage branch.

### F13 — Canonical opening gifts a full ten-machine fleet — STILL OPEN

- **Evidence:** `src/farmbench/engine/scenario.ts`:312 builds machines unconditionally from `catalog.equipment.starting_fleet`; probe returned 10 machines. No service-operator opening in `scenario-library.ts`. Capital payback cannot be measured.
- **Fix:** add a `custom_hire_operator` opening with 1–2 machines and smaller cash, selectable via run config.

### F15 — `NEGATIVE_MARGIN` rolled back a real loss — FIXED since v1

- **v1 symptom:** cost ≥ income returned a non-OK code and the batch discarded the loss.
- **Current status:** FIXED. `record_ancillary_income` posts a `cash` credit for `netCents < 0` (`finance.ts`:1668-1675) and returns `OK` (`:1772`). Probe: gross 1,000c, cost 4,000c → `netCents: -3000`, `OK`, cash −3,000c.
- **Fix:** none required; keep the regression test.

### F16 — Three-strike lockout punished normal capped jobs — FIXED since v1

- **Current status:** FIXED by F1. Cap truncation returns `OK`, so the dispatcher's failure counter (`src/farmbench/runner/dispatcher.ts`:1137-1147) is cleared, not incremented. `invokeBatch` rollback (`:1229-1242`) only triggers on `!result.ok`.
- **Fix:** none required.

### N2 — `get_competitors` "shared contractor capacity" is inert — NEW / still-open (Low)

- **Evidence:** the `get_competitors` description promises "shared labour/contractor capacity" (`src/farmbench/tools/registry/advanced-systems.ts`:1613), but on the seed-1 opening `state.competitors` is empty, so the probe returned `npcContractorCapacityPct: 0`, `competitorCount: 0`. The only tool that mentions contractor capacity reveals nothing for this persona.
- **Fix:** seed the competitor arena for the standard opening, or drop the contractor-capacity claim from the description.

### N3 — `customWorkMarginCents` dead; payout margin duplicated inline — NEW / still-open (Low)

- **Evidence:** `customWorkMarginCents` (`src/farmbench/engine/ancillary-income.ts#customWorkMarginCents`:119) has no tool caller (`grep` shows only public barrels); `record_ancillary_income` computes `netCents = recordedCents - costCents` inline (`finance.ts`:1644).
- **Fix:** call the engine helper for the payout so margin math has one source of truth.

---

## Fix order (suggested)

1. F2/F9 → F14 → N1 (introduce real demand, a sell-side flow and validated clients/booking ids).
2. F5 → F6 (make quotes, capacity drawdown and reputation decision-relevant; close N2).
3. F4 → F3b → F12/N3 (charge liability, enforce dominance, wire hour/margin helpers).
4. F8 → F11 → F7 → F17 (correct cost/quality attribution and unify cancellation).
5. F10 → F13 (discovery and a measurable opening).
6. F18 + calibration (publish a reproducible baseline only after the above, with external data).

## Verification checklist after fixes

- [ ] `get_contractor_market` exposes a seeded quote without mutating state; capacity falls after a booking; contractor score changes the quote (F5/F6).
- [ ] Two jobs in one phase cannot exceed `phaseAncillaryCapCents` total (already true) and repeated cap-hitting income is rejected by the dominance guard (F3b).
- [ ] A late job posts a `losses` entry equal to `customWorkLateLiabilityCents`; client id must be a real neighbour (F4/F14).
- [ ] `hire_contractor(till)` posts fuel/wear and advances engine hours; `plant`/`drill`/`spray` settle or are rejected with an enabling tool (F8/F11).
- [ ] `share_equipment` produces positive `custom_work` revenue for a lending fee (F7).
- [ ] Cancellation uses one published constant (F17) and booking ids never collide (N1).
- [ ] `get_profit_levers` lists custom-hire levers (F10) and `get_competitors` exposes real contractor capacity or drops the claim (N2).
- [ ] A `custom_hire_year` seed-1 run completes 1,460 ticks and publishes opening/terminal NAV with positive custom-work gross (F18).

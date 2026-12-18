# Spray-ticket writer farmer — agent-readiness audit (v6 re-audit)

**Overall verdict: Partially functional.**
**Technical support: Partially functional.** The spray-ticket field path is exposed, reachable and settled: precision fields are extracted at booking, persisted on the work order, and consumed by live drift-complaint and stop-breach settlement. But the completeness grade is not a booking or efficacy gate, instruction wording is not consumed by spray settlement, the automatic stop control is a caller-supplied proxy, and several advertised mechanics are dead or misleading.
**Economic viability: Not verifiable.** No fixed-seed dispatcher probe was run (no tests, no live provider, no season simulation). The only committed persona-profit evidence is a direct NAV proxy that patches `verification.traceabilityCreditCents`, so it does not demonstrate that writing tickets pays. No profitability claim is made for this persona on seed 1 or any other seed.

## Audit frame (applies to every evidence item in this folder)

- **Seed:** `1` (illustrative fixed seed recorded for the persona; not executed).
- **Ruleset:** `standard` (`scenario.ts#buildStartingState` stamps `configId: 'standard'` at `:769`).
- **Opening scenario:** committed default opening — owner-only farm, delivered serviceable fleet, no hired hands (`src/farmbench/engine/scenario.ts#buildStartingState`).
- **Horizon:** 365 days / 1,460 ticks, four interactive phases per day (`lat.md/README.md`, `DAYS_PER_CROP_YEAR`).
- **Runtime behavior:** **not re-probed.** No `bun test`, no check chain, no live model provider, and no fixed-seed public-dispatcher probe (the latter requires explicit operator authorization, which was not given). All findings are derived from current source and current `lat.md` docs.
- **Evidence labels:** **source-verified** = read in this checkout; **committed-artifact** = doc/committed artifact claim; **runtime-probed** = none; **historical** = prior audit / CHANGELOG lead only.

## Persona under test

A ticket perfectionist whose entire edge is documentation: write complete spray tickets (`mapRef`, `bufferM`, `stopRule`, `rateCardId`, `readBack`), grade instruction wording, price drift honestly, and pay stop-breach charges. The agent does **not** decide pest threshold, check label legality, or clean sprayers. Scope guardrails from the prompt are respected: those strategies are out of scope except where a ticket field directly changes them.

## Stage documents

| # | Stage | Files / actions | Stage verdict |
|---|---|---|---|
| 1 | Orientation | `get_field_status`, `get_spray_stop_status`, `get_observation`, `scout_field` | [01-orientation.md](01-orientation.md) — partial (oracle + schema gap) |
| 2 | Ticket writing | `spray_field` (`action=spray`), `activate_work_order` | [02-ticket-writing.md](02-ticket-writing.md) — functional with caveat |
| 3 | Instruction quality | `instructionText`/`instruction`, `sprayTicketCompleteness`, `scoreSprayTicketInstruction` | [03-instruction-quality.md](03-instruction-quality.md) — partial |
| 4 | Drift terms | `get_spray_stop_status`, `applySprayDriftComplaints`, `driftSetbackDistanceM`, `driftDepositionFactor` | [04-drift-terms.md](04-drift-terms.md) — partial |
| 5 | Stop breaches | `priceSprayStopBreach`, `recordSprayStopBreachViolations`, scheduler pause | [05-stop-breaches.md](05-stop-breaches.md) — partial |
| 6 | Execution | `runScheduler`, `applySprayWorkOrder`, `verify_field`, `manage_sprayer` | [06-execution.md](06-execution.md) — functional with gaps |
| 7 | Profit | harvest lots, sale gates, ledger, dual-basis NAV, second cycle | [07-profit.md](07-profit.md) — functional; persona profitability not verifiable |

## Findings summary

Ranked: **Critical 0, High 3, Medium 6, Low 2** (11 total). See [findings-and-fixes.md](findings-and-fixes.md) for exact file/symbol fixes and positive/negative regression scenarios.

- **T-01 (High)** — Blank/vague tickets book and run (booking + efficacy) identically; completeness only prices drift and never gates booking, and strict mode is a caller-supplied proxy lens. Confirmed at current symbol owners `spray-ticket-terms.ts#scoreSprayTicketInstruction:148` and `registry-work-orders.ts#createSprayWorkOrder:2082-2111`.
- **T-02 (High)** — Stop discipline is opt-in twice over (ticket `stopRule` + `strictTicketPolicy`); default mode only discovers a worked-through breach at completion. `recordSprayStopBreachViolations` adds a fine consequence but is not a control fix.
- **N-01 (High)** — `get_spray_stop_status` is an exact future-weather oracle (any day ≥1 reaches seeded `dailyWeather`), and a day >365 throws a harness-classified `RangeError`.
- **T-03, N-02, N-03, N-04, N-05, N-08 (Medium)** — optional ticket metadata, schema/advertised-arg gap, two drift tolerances, wording stored but not settled, double violation per breach, profitability evidence proxy-only.
- **T-04, N-06 (Low)** — dead helpers/doc drift, applicator-skill factor not a spray caller.

## Resolved since prior audit

No prior finding is resolved. T-01..T-04 were all re-verified against current `src/farmbench` and remain open. T-02 gained a live `recordSprayStopBreachViolations` compliance consequence (`engine/compliance.ts:878-899`, called from `:322` inside `sweepComplianceFilings`) that strengthens the fine but is **not** a control fix. The re-audit guard was honored: no resolved item is reported as open, and the still-open item (T-01) is confirmed at its current symbol owner. Details in [findings-and-fixes.md](findings-and-fixes.md#resolved-since-prior-audit).

## Verification

See [verification.md](verification.md) for the symbol-by-symbol caller search, what was and was not executed, and the limits of source-only evidence.

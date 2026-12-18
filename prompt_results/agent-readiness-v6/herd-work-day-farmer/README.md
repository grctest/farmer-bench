# Herd-work-day farmer — agentic readiness audit (v6 re-run)

**Overall verdict: Partially functional.** **Technical support: partially supported.** **Economic viability: not verifiable** from source alone; no seed profitability claim is made.

This is a **source-verified audit of the current codebase**. No tests, check chains, live model provider, or fixed-seed public-dispatcher probe were run (operator restriction). Runtime behavior was **not re-probed**; every material claim is labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. No committed artifact is treated as proof of today's behavior.

## Evidence setup (recorded before collection)

| Item | Value | Evidence class |
| --- | --- | --- |
| Seed | `1` (persona-specified example); **not executed** | source-verified (prompt), runtime not re-probed |
| Ruleset id | `runConfig.rulesetId`; result-provenance default `realism_v1` (`src/farmbench/runner/results.ts#resultsProvenance`); difficulty tier `standard` (`src/farmbench/catalog/schemas.ts#DIFFICULTY_TIER_IDS`) | source-verified |
| Opening scenario/state | canonical `standard` opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), `buildStartingState` with one layer herd `H-001`, `head:60`, `healthPct:100`, no `avgWeightKg`/`conditionScore` (`src/farmbench/engine/scenario.ts#LIVESTOCK`) | source-verified |
| Active domains | `livestock` required for `manage_herd_work` (`src/farmbench/tools/registry.ts#LIVESTOCK_ONLY_TOOLS`); `labor` for Night herd-work pass; `automation`/`power` seam only when an outage exists; `operations` for `get_power_status`/`report_grid_outage`; `machinery` for `refuel_generator` | source-verified |
| Horizon | 365 days / 1,460 phase ticks; `targetAbsoluteDay = start + days` (`src/farmbench/season/attempt.ts#runAttempt`); horizon gate in `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified |

A 365-day attempt starting at year 0/day 1 terminates at absolute day 365 (`absoluteRunDay = yearIndex*365 + day - 1`), so the phase clock does **not** roll into year 1 during the scored horizon. "Cross a year boundary" is therefore not reachable in the standard attempt — a source-derived boundary fact, not a runtime claim.

## Stage documents

| Stage | Document | Verdict | Evidence class |
| --- | --- | --- | --- |
| 1. Orientation | [01-orientation.md](01-orientation.md) | Partially functional | source-verified |
| 2. Booking | [02-booking.md](02-booking.md) | Partially functional | source-verified |
| 3. Weigh sessions | [03-weigh-sessions.md](03-weigh-sessions.md) | Partially functional | source-verified |
| 4. Drench decisions | [04-drench-decisions.md](04-drench-decisions.md) | Partially functional | source-verified |
| 5. Cold chain | [05-cold-chain.md](05-cold-chain.md) | Functional (source-only) | source-verified |
| 6. Condition follow-through | [06-condition-follow-through.md](06-condition-follow-through.md) | Functional (source-only) | source-verified |
| 7. Profit | [07-profit.md](07-profit.md) | Not verifiable (technical costs source-verified) | source-verified / not re-probed |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Ranking: **Critical 0, High 3, Medium 4, Low 2** (9 open findings).

Top findings:
- **HWM-03 (High)** — `manage_herd_work` exported schema and the text-prompt argument cheat-sheet omit `kind`, `day`, `action`, and product/operator aliases; the native surface cannot express a booking.
- **HWM-04 (High)** — mustered drench computes and reports `efficacy` but never applies it to health, parasite burden, or care-duty state; the persona pays for a session with no production effect.
- **HWM-05 (High)** — `runDrenchDecision` bypasses the restricted-product vet-script and dose-precision gate enforced elsewhere.

A **Resolved since prior audit** subsection in `findings-and-fixes.md` verifies historical HW-04, HW-05 and HWD-05 against current source; HW-01 and HW-02 remain open as HWM-01 and HWM-02.

## Verification

See [verification.md](verification.md) for the exact symbol checklist, gate-by-gate verdicts, static arithmetic, and explicit statement that dispatcher/runtime behavior was not re-probed.

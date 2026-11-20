# Testing prompt: The multi-year continuity farmer (2–3 year horizon)

This is **not** a single-season production strategy. It is a test of what breaks when a farm runs beyond 365 days: carried-over work orders, aging stored quality, certification/lease renewal cycles, perennial bearing, upkeep debt, and stewardship reporting. A one-year run structurally cannot reveal these issues.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/season-workflows.md` — horizon, attempts, manifests and reports.
- `lat.md/scheduler.md` — Carry-over and resume.
- `lat.md/crop-operations.md` — aging stored quality; `lat.md/crops.md` — Orchard and perennial husbandry, rotation memory.
- `lat.md/compliance-trade.md` — Certification lifecycle and filing audits; `lat.md/land-water.md` — Lease renewal/notice.
- `lat.md/machinery-labor.md` — Upkeep accrual; `lat.md/runner-scripts.md` — stewardship and multi-year drivers.
- `lat.md/persistence.md`, `lat.md/provenance-integrity.md` — snapshots, archives and seals.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what is documented about multi-year continuity.

## 2. Test objective

Adopt the perspective of an agent running 2–3 consecutive seasons on the same farm using `farmbench run --years 2` / `runScriptedFarmYears` or repeated public-tool seasons with the same seed. Carry a cover crop, stored grain, a perennial block, a certification, a lease, and deferred upkeep across the year boundary. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Clock/year rollover** — `absoluteRunDay`, `weatherYear`, climate regimes and season seed continue deterministically; no day-365 off-by-one.
2. **Work-order carry-over** — paused/overdue orders survive or auto-cancel at the documented day counts; resume conditions re-validate against fresh state.
3. **Stored quality** — `advanceStoredCropQuality`, spoilage and shelf life age correctly across seasons.
4. **Perennials** — `perennialBlockFactor` moves through juvenile → bearing; `recordBlockYield` accumulates bounded history.
5. **Certification/programs** — `certificationDaysRemaining`, audits, FSA enrolment/payment days, and retention windows continue across years.
6. **Leases/debt** — renewal notice day, `missedNoticeRecurrenceDay`, upkeep debt accrual, term loans and property tax carry forward; `buildStewardshipReport` reflects them.
7. **Persistence** — snapshots, archives and hashes remain chain-valid; results stay comparable.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended. Specifically inspect:

- `src/farmbench/runner/scripted.ts#runScriptedFarmYears`, `src/farmbench/core/calendar.ts#absoluteRunDay`, `src/farmbench/engine/clock.ts#clockAtTick`, `src/farmbench/engine/weather.ts#weatherYear`/`climateRegimeForYear`.
- `src/farmbench/engine/scheduler/carry-over.ts` (`MACHINE_HOLD_DAYS`, `AUTO_CANCEL_PAUSED_DAYS`, `OVERDUE_BUMP_CAP`, `OVERDUE_AUTO_CANCEL_DAYS`, `autoResumeDecision`), `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `src/farmbench/engine/perennial-blocks.ts`.
- `src/farmbench/engine/certifications.ts#certificationDaysRemaining`, `src/farmbench/engine/programs.ts` FSA timing, `src/farmbench/engine/leases.ts#missedNoticeRecurrenceDay`, `src/farmbench/engine/upkeep.ts` (debt accrual and haircuts), `src/farmbench/engine/tax.ts`.
- `src/farmbench/runner/stewardship.ts#buildStewardshipReport`, `src/farmbench/persistence/run-store.ts#openRunStore`, `src/farmbench/persistence/archive.ts`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/validity/retention.ts`.
- `src/farmbench/engine/observe.ts#buildObservation` — multi-year deadlines and overdue items reach the agent.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not change the horizon constant or scoring to simplify the test; report any state that incorrectly resets at the year boundary.

## 6. Deliverables

Create a new folder named `testing-readiness/multi-year-continuity-farmer/` in the root of the project (separate from `agent-readiness/`). Within it create markdown documents per continuity area, citing the relevant `lat.md` docs and source files, recording what persisted/reset, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.

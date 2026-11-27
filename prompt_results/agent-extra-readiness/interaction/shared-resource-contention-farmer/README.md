# Shared-resource-contention farmer — readiness audit index

Scope: one narrow systems lens — **do contractor bookings across enterprises respect a shared weekly crew-day pool and a consistent cancellation penalty?** The audit drives a fixed `--seed 1` run through the public tool surface (`createRun` → `createSession` → `invokeTool`), books two contractor services in one week and a later week, reconciles drawn crew days against the seeded pool, cancels from both services, and sleeps past a booking to check settlement. It does not audit broad profitability, home life, field-coverage tech trees, or unrelated enterprise physics. Field-coverage docs were read only as background and never used as crew-day evidence.

## Probe setup

All observed results below were produced by actually running the repository through its public tool surface with the working Bun at `/workspace/.tools/bun` (project declares Bun ≥ 1.3.14). No live model provider was invoked; the persona was driven by deterministic dispatcher calls. `FARMBENCH_DATA_DIR` was set to a unique probe directory for every run. Every JSON value quoted in the stage docs and `findings-and-fixes.md` comes from one of the runs below; nothing was hand-authored. Probe scripts live in `/tmp/opencode/probe-interaction-06/` (kept small; tmpfs-limited) and do not modify `src/`, `tests/`, or `lat.md/`.

| Probe | Command (with `export PATH="/workspace/.tools:$PATH"` and `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-interaction-06`) | Observed result |
|---|---|---|
| Environment / smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, `run_id: "smoke"`, `phasesAdvanced: 4`, `finalClock: {yearIndex:0, day:2, phase:"morning", ticks:4}`, `stateHash: e4f7b0d0…` |
| Orientation & first pass | `bun /tmp/opencode/probe-interaction-06/probe.ts` | Tools `get_contractor_rate, get_contractor_market, hire_contractor, cancel_contractor_booking`; observation has a `contractor` key; market shows `bookedCrewDays:0` after a booking. **Superseded**: identical args + reset rounds produced idempotent cache hits, so repeated-booking rows were not independent calls. |
| Booking chain (authoritative) | `bun /tmp/opencode/probe-interaction-06/probe2.ts` | Unique `callId` per call: tiling W2 remaining 100 → 90.91 → 81.82 across three bookings; fourth 4-crew-day booking `CONTRACTOR_UNAVAILABLE`, `nextAvailableWeek:2`; immediate `combine_harvest` ×4 all `OK` with `drawn` unchanged; cancellation ratios 0.25 for both services. |
| Observation / rate / exhaustion | `bun /tmp/opencode/probe-interaction-06/probe3.ts` | `observation.contractor = {bookings:[], npcContractorCapacityPct:0}`, no contractor opportunity at day 1; `get_contractor_rate {baseCents:3500, remainingCapacityPct:50} → 4813`; `get_competitors.contractorSource: "seeded_regional_market"`; exhausted booking returns `nextAvailableWeek:2` (same week); market still `remainingCapacityPct:100`. |
| Settlement probe | `bun /tmp/opencode/probe-interaction-06/probe4.ts` | Book `tiling` dueDay 15 at day 1 (no ledger/cash movement), then `end_phase {wake_in_days:25}` → day 26: booking still in `state.scheduled` (qty 4), zero contractor/cancellation ledger postings, pool still drawn (adjusted 63.64%). |
| Static caller trace | `grep`/`glob`/`read` over `src/farmbench/**/*.ts` | Live-caller chains and dead helpers recorded per finding; no source file was edited. |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent sees before reserving capacity.
2. [Pool baseline](02-pool-baseline.md) — `contractorPoolCrewDays` vs the authoritative remaining pool.
3. [Context feed](03-context-feed.md) — `contractorContext` → `bookContractor` drawdown wiring.
4. [First booking](04-first-booking.md) — reservation, locking and the first pool drawdown.
5. [Repeated bookings](05-repeated-bookings.md) — same-week bounds and the immediate-hire bypass.
6. [Cross-week booking](06-cross-week-booking.md) — per-week independence and cross-service (enterprise) contention.
7. [Cancellation consistency](07-cancellation-consistency.md) — one penalty rule across enterprises.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observability, unused-bookings close-out, and the final verdict.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `hire_contractor`'s immediate branch never writes a `contractor_booking`, so repeated same-week hires bypass the pool: 4×4 crew days accepted on a 21-day pool with `drawn` unchanged and market still reporting 100%.
2. **High** — `get_contractor_market` and `get_competitors` publish NPC-only quotes and ignore the agent's own bookings: after 3/11 crew days drawn, the market still reports `bookedCrewDays:0`, `remainingCapacityPct:100`.
3. **High** — future bookings hold no cash and are never settled: sleeping 25 days past a dueDay-15 booking leaves it scheduled with no penalty ledger posting, so the documented 25% unused penalty never fires and capacity leaks permanently.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (`plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` deliberately excluded). Primary anchors: `lat.md/machinery-labor.md#Contractor capacity` (lines 43–47), `lat.md/scheduler.md#Capacity` (25–29), `lat.md/compliance-trade.md#Specialty contracts and identity preservation` (43–47), `lat.md/engine-support.md#Commerce and friction` (43–47), `lat.md/crop-operations.md#Harvest logistics` (60–64), `lat.md/tools.md#Tool registry` / `#Observations`, `lat.md/tool-catalog.md#Machinery and labor`, `lat.md/tool-domains.md#Registry groups` / `#Result codes`, `lat.md/simulation.md#Phase clock`, `lat.md/finance.md#Ledger` / `#Night settlement`, `lat.md/enterprise-economics.md#Ancillary income`, `lat.md/state-seams.md#Field and records`.

Note on anchor fit: the prompt's third anchor, `lat.md/compliance-trade.md#Specialty contracts and identity preservation`, documents IP/malting lot discounts, not contractor commitments or cancellation penalties; no `lat.md` page states a cross-enterprise shared-crew-day invariant or a uniform cancellation rule. The only published statements of the 25% term are source doc-comments and tool descriptions. That documentation gap is itself recorded in the findings.

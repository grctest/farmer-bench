# Verification

## Scope and method

Audit performed on 2026-12-29 against the current tree, using only:

- the non-test `lat.md/` docs (no `plans/`, `deferred/`, `lat.md/tests/**` or
  `lat.md/.cache/**`) plus root `README.md`;
- `src/` source reads and symbol/caller tracing;
- fixed-seed dispatcher probes (`--seed 1`) through the public tool surface;
- the committed seed-1 reference artifact (`docs/reference/scripted-year-baseline.json`).

No model provider was invoked. No files under `src/`, `tests/`, catalogs, config, or
`lat.md/` were modified; only this report folder was written.

## Evidence classes

| Class | Count | Meaning |
|---|---|---|
| `source-verified` | All anchors below | Symbol exists, is exported/used as described, and the live caller chain was traced in the current tree. |
| `runtime-probed` | probe-01, probe-02, probe-03 | Observed through `createSession`/`invokeTool` on seed `1` (dispatcher path). |
| `reference-artifact` | 1 (negative) | `docs/reference/scripted-year-baseline.json` contains no contractor metrics. |

## Probes (all seed 1, deterministic)

| Probe | What it establishes | Result file |
|---|---|---|
| `probes/probe-01-orientation-surfaces.seed1.ts` | Market vs observation vs machinery-status vs shared-market vs worker-exposure quote parity; immediate-hire marker visibility; tool-level NPC-share gate vs pure `bookContractor` | `probes/probe-01-orientation-surfaces.seed1.out` |
| `probes/probe-02-shared-pool-contention.seed1.ts` | Shared pool across three field enterprises; bounded repeated bookings; cross-week independence; multi-week crew-day split; refusal payload | `probes/probe-02-shared-pool-contention.seed1.out` |
| `probes/probe-03-cancellation-and-settlement.seed1.ts` | 25% penalty parity for two enterprises; capacity release on cancel; settlement charge + standing; mid-week pool release and same-week rebook | `probes/probe-03-cancellation-and-settlement.seed1.out` |

Run each with:

```sh
bun prompt_results/agent-extra-readiness/interaction/shared-resource-contention-farmer/probes/<probe>.ts
```

The probes use `createRun({ seed: '1', catalog })`, `createSession`, and `invokeTool`
(`src/farmbench/runner/dispatcher.ts`) only — no engine mutation helpers were bypassed.

## Key runtime observations

- `contractorPoolCrewDays('1','till',0,0) = 26`; base `till` week-0 market quote is
  pool 26 / seeded 4 / available 9 / rate 3930c (`probe-01`).
- Observation reports the same pool but `availableCrewDays: 22`, `remainingCapacityPct:
  84.62`, `quotedRateCents: 2590` (`probe-01`), and ignores the immediate-hire 4-crew-day
  drawdown (`probe-01` afterImmediateHire).
- Three same-week bookings across three field enterprises consume the shared pool; an
  8-crew-day request is refused against the 4 remaining (`probe-02`); week 1 remains
  independent and bookable (`probe-02`); a multi-week window splits 4 crew-days 2/2 across
  its two weeks (`probe-02`).
- Cancelling two enterprise bookings replaces exactly 25%/25% of the locked costs
  (25,900c / 22,663c) and restores the week's capacity (`probe-03`).
- After a day-3 settlement, week-0 capacity is released (booked 8→4, available 7→9) and a
  new same-week booking succeeds (`probe-03`) — the key contention finding F1.
- A direct `bookContractor(..., npcBookedSharePct: 54.55, crewDays: 8)` returns `ok: true`
  while the published `availableCrewDays` is 6 (`probe-01`) — finding F2.

## Source anchors verified (current tree)

| Anchor | Status |
|---|---|
| `src/farmbench/engine/contractor-capacity.ts#bookContractor` | Present; live callers: `hire-contractor.ts:633`, `hire-contractor.ts:832`, `custom-job-market.ts:237` |
| `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays` | Present; caller: `contractorWeekQuote` (`:342`); also re-exported publicly |
| `src/farmbench/engine/contractor-capacity.ts#contractorWeekQuote` | Present; used by market/observation/tiling/crewPool paths |
| `src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyCents` | Present, **no live caller** (tests only) — finding F5 |
| `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT` | Re-exported; defined in `contractor-terms.ts:8`; live callers in `hire-contractor.ts`, `machinery.ts`, `coop-system.ts` |
| `src/farmbench/tools/registry/machinery/hire-contractor.ts#contractorContext` | Present; live callers at `hire-contractor.ts` (7), `machinery.ts:463,474`, `markets.ts:423`, `advanced-systems.ts:3188` |
| `src/farmbench/tools/registry/machinery/hire-contractor.ts#bookedCrewDaysForWeek` | Present; used by `contractorContext`, `hire-contractor` gate, `machinery.ts:484` |
| `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` | Present; live caller `labor-system.ts:582` via `runNightDomainPasses` → `createLaborSystem` |
| `src/farmbench/tools/registry/machinery.ts#get_contractor_market` / `#cancel_contractor_booking` | Present and registered via `machineryToolEntries` → `tools/registry.ts:190` |
| `src/farmbench/engine/workforce.ts#crewPoolStatus` | Present; single caller `get_worker_exposure` (`labor.ts:2195`) |
| `lat.md/machinery-labor.md#Contractor capacity` | Read; contract matches code except for the NPC-share drop and settlement release |
| `lat.md/scheduler.md#Capacity` | Read; scheduler capacity derivation is unrelated to contractor pools (contractor crew-days are not scheduler slots) |
| `lat.md/scheduler.md#Contractor service contracts` | Read; booking/quote context documented |
| `lat.md/compliance-trade.md#Specialty contracts and identity preservation` | Read as background only; no contractor crew-day penalty authority lives here (scope guard) |

## Limitations

- **365-day live dispatcher years were not run** (≈16 s per simulated day in this
  environment; a full year is impractical here). The committed
  `docs/reference/scripted-year-baseline.json` seed-1 attempt exposes only outcome/NAV/
  profit/hash, so year-scale contractor contention cannot be artifact-verified. Year-scale
  statements therefore rest on source tracing plus the fixed-seed short probes.
- The probes exercise seed `1` on the `standard` ruleset with the catalog loaded; other
  seeds are source-traced (the pool/share functions are seeded and pure) but not probed.
- The probes call the dispatcher tool surface; they do not run an LLM loop or an end-of-year
  scoring pass.
- `bun test tests/contractor-quote.test.ts` passes (12/12). The adjacent
  `tests/contractor-hire-recorded-only.test.ts` currently has 2 pre-existing failures
  (`ENABLING_TOOL_REQUIRED` without a crops catalog and `FROST_RISK` on a mature stand) that
  are unrelated to this audit's lens and were not modified.

## Evidence-class summary by stage

| Stage | Evidence |
|---|---|
| 01 Orientation | `runtime-probed` (probe-01) + `source-verified` (`observe-views.ts`, `machinery.ts`, `workforce.ts`, `labor.ts`) |
| 02 Pool baseline | `runtime-probed` (probe-01) + `source-verified` (`contractor-capacity.ts`) |
| 03 Context feed | `runtime-probed` (probe-01/02) + `source-verified` (`hire-contractor.ts`, `custom-job-market.ts`) |
| 04 First booking | `runtime-probed` (probe-01/02) + `source-verified` (`hire-contractor.ts`) |
| 05 Repeated bookings | `runtime-probed` (probe-02/03) + `source-verified` (`bookedCrewDaysForWeek`, `settleDueContractorBookings`) |
| 06 Cross-week booking | `runtime-probed` (probe-02) + `source-verified` |
| 07 Cancellation consistency | `runtime-probed` (probe-03) + `source-verified` (`contractor-terms.ts`, `coop-system.ts`, `machinery.ts`) |
| 08 Evidence and settlement | `runtime-probed` (probe-03) + `source-verified` + `reference-artifact` (no contractor metrics) |

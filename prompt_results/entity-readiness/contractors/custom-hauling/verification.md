# Verification method and limits — `hauling`

## Fixed scenario reasoned about

| Parameter | Value |
|---|---|
| Seed | `audit-hauling-2026` |
| Ruleset | `standard` (`configId: standard`), default run config |
| Opening scenario | `buildStartingState` canonical home-place farm: one 40.0-acre field `F-001`, 10,000,000c opening cash, starting fleet including `grain_truck_25t`, owner-only crew, contractor standing 50, `allowExternalLabor` default true, day 1 morning |
| Horizon | 365 days / 1,460 ticks, `yearIndex` 0; year-boundary and second-cycle behaviour reasoned from source, not executed |
| Persona | An AI agent running a full season that must move grain after harvest and choose between an owned truck/operator, an elevator `scheduleHaul` delivery and a `hauling` crew hire |

The exact seeded pool/booked-share draws for this seed are **not computed**. `uniform` is a blake2b-keyed draw (`core/rng.ts`), which cannot be evaluated by hand; the report uses the source-derived bounds instead (hauling pool 51–69 crew-days, peak share 0.55–<1.0). This is stated rather than guessed.

## Evidence classes

- **source-verified** — read directly from the current tree under `src/farmbench/` (the class used for all findings).
- **committed-artifact** — checked-in reference output: `docs/reference/tools/machinery-4.json` (provider schema for `hire_contractor`), `docs/reference/scripted-year-baseline.json` (standard ruleset, 365 days, seeds 1–3 all `profitable: false`; one `31-haul-booking-queue-farmer` lens at +18,950c cash on seed 3). Artifacts are dated evidence, not proof that today's source behaves identically.
- **runtime-probed** — **none**. No dispatcher probe, script, test, tick or provider call was run.
- **historical** — prior reports (`prompt_results/entity-readiness/contractors/custom-trucking/findings-and-fixes.md`) and `CHANGELOG.md`. They were consulted only after forming findings, for finding-ID continuity and cross-check. The trucking audit shares the same `hire_contractor` surface; my independent source re-derivation agrees with its overlapping findings (immediate drawdown, recycled ids, standing in the rate, hint cap, duplicated authorities). No claim in this audit relies on that report.

## What was done

1. Read the audit prompt in full, then the required design documents: `README.md`, `CHANGELOG.md`, and the non-test Markdown under `lat.md/` (machinery-labor, scheduler, simulation, crop-operations, marketing-channels, events-markets, finance, finance-night, community-welfare, compliance-trade, tool-catalog, tool-domains, tool-plumbing, tools, scoring, invariants, error-model, engine-support). The remaining root docs were scanned for contractor/hauling references rather than quoted.
2. Re-derived the entity from source, starting at `TOOL_REGISTRY`/`availableToolsForState`, following `hireContractorToolEntry` → `bookContractor`/`contractorWeekQuote`/`contractorRate` → `settleDueContractorBookings`/`settleBookingForfeiture` → `outstandingObligationsCents`/observation → `assertScheduledItems`/`assertUniqueIds`.
3. Traced both directions of the haul boundary: the recorded-only hire and the real `schedule_delivery`/`haul_load`/`settle_elevator` path, plus `sell_spot {scheduleHaul:true}`.
4. Checked committed artifacts for the provider schema and reference-year economics.
5. Wrote the 12 stage documents, this method note and the findings file.

## What was not done (hard constraints honoured)

- **No tests** were run (`bun test` or any single test file), and the **check chain** was not run.
- **No live model provider** was called.
- **No source, test, catalog, configuration or `lat.md/` file was modified.** Only this report folder under `prompt_results/` was written.
- No dispatcher/runtime probe was authorized, so every behavioural statement about execution is marked as source-derived. A source-only audit can establish a defect or an impossibility; it does not claim runtime success.

## Re-check of the prompt's retained caveat (HL-01)

The prompt's current-implementation note says HL-01 ("immediate haul moves grain bypassing gates while labelled recorded-only") remains High. No `HL-01` record exists in the current tree. Re-derived source-first: the `hire_contractor` immediate `hauling` branch does **not** move grain. `hire-contractor.ts` (801–845, 861–1210, 1211–1276) validates the lot and bushels, posts the cost, appends a completed order with no `effectData` and adjusts standing; `next` stays `state`. `applyHaulWorkOrder` is reachable only for work orders carrying `effectData.kind === 'haul_grain'` (`crop-operations.ts:1615-1617`, `crop-completion.ts:1799-1801`), and the scheduler never dispatches an already-complete order. I therefore do not re-report the concern as worded. If HL-01 refers to the real `haul_load` path instead, that path enforces the lot unit, same-day delivery booking, truck payload/GVW/axle gate and freight (`logistics.ts:946-1294`) and requires the elevator lot for settlement (`logistics.ts:1496-1533`).

## Findings that are source-derived impossibilities vs. runtime claims

- Source-derived (can be asserted without execution): no grain movement from a haul hire; no field effect at settlement; no truck/operator substitution; capacity drawdown not persisted; booking-id reuse; duplicate notice ids; standing entering the rate; uncapped availability hint; schema/doc drift.
- Runtime claims: **none made**. Whether a fixed-seed 365-day run reaches terminal state without harness faults, and whether a provider follows the delivery chain, are marked **not re-probed**.

## Deliverables

`README.md` (index + verdict), `01-identity-discovery.md` … `12-profit-invariants-repeatability.md` (one per section-3 stage, each with an evidence matrix and full trace), `findings-and-fixes.md` (0 Critical · 3 High · 8 Medium · 10 Low), `verification.md` (this file).

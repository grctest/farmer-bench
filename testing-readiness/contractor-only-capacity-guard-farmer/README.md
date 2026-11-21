# Analysis readiness audit — the contractor-only capacity-guard farmer

## Scope

This folder is the **analysis-only** deliverable for testing prompt `testing_prompts/09-contractor-only-capacity-guard-farmer.md`. It asks whether a fixed-seed agent that owns **zero machines** can get a full season of planting, spraying and harvesting done purely by booking contractors, while honouring quoted rates and non-overlapping windows, cancelling at least one booking to observe the penalty, and checking whether reputation changes available capacity.

Guardrails honoured: home life / post-death succession were not analysed; no machinery was bought to work around a capacity dead end (the dead end is recorded as a finding); no source, rule, golden file, fixture, or `lat.md/` file was modified; no live model provider was invoked.

## Seed and method

- Seed: `1` throughout (`createRun({ seed: '1' })`, `farmbench run --driver scripted_farm_year --seed 1`).
- Grounding: every non-test `lat.md/*.md` doc plus root `README.md`; special focus on `machinery-labor`, `scheduler`, `community-welfare`, `events-markets`, `finance`, `tool-catalog`. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` content was used.
- Cross-relevance: `agent-readiness-v2/README.md`, `agent-readiness-v2/custom-hire-operator-farmer/**` (all stage docs + findings), plus `agent-readiness/findings-and-fixes.md` and `agent-readiness/implementation-status.md`. The v2 custom-hire scenario is the same subsystem seen from the **sell** side; its F5/F6/F8/F10/F11/F17/N1 findings are directly relevant and are cross-cited below.
- Reality check: every symbol named in prompt section 4 was opened at its current source location; claims in section 3 were verified by code trace and by provider-free dispatcher probes.
- Runtime evidence: probe scripts under `/tmp/opencode/contractor-only-capacity-guard-farmer/`, run with `/workspace/.tools/bun` (Bun 1.4.4). Probes used only `createRun` → `createSession` → `invokeTool`, engine helper imports, and `endPhase`; **no live provider**.
- Accuracy note: the repository was being edited concurrently during this audit (several contractor/tool files changed between the first and last probe). All line numbers and all quoted probe outputs below were re-verified against the tree as of **2026-11-21 13:12 UTC**. Where a probe could not establish a fact, the text says "needs runtime confirmation".

## Verdict table per capacity area

| Area | Verdict | One-line basis |
|---|---|---|
| Quote and book | **PARTIAL** | Real seeded quotes, real bookings, real till fuel/wear; `get_contractor_rate` is still a caller-fed calculator, spray/plant/drill immediate hire throws a harness error, and overlapping windows are accepted. |
| Contractor-pool capacity | **GUARDED** (recently fixed) | `bookContractor` now draws down booked crew-days from `state.scheduled` and applies contractor reputation; a second same-week booking was rejected `CONTRACTOR_UNAVAILABLE`. |
| Scheduler capacity | **UNGUARDED** for this persona | `get_action_capacity` / `schedulableCrewSlots` report owned crew and a 1-machine floor; they contain no contractor-slot view. |
| Cancellation | **PARTIAL** | Penalty charged once (3,680c = 25% of 14,720c) and capacity is freed, but the documented engine penalty is 15% and `nextAvailableWeek` reports an already-full week. |
| Reputation | **GUARDED** (with observability gap) | Contractor score now changes adjusted capacity and quote (15→72.77%, 50→84.62%, 85→96.46% for till); no public tool writes the `contractor` counterparty score directly. |
| Work-order completion | **PARTIAL** | Contractor harvest/till route through the same completion handlers; future `contractor_booking` payables never materialise into work orders, and planting/spraying cannot complete. |
| Dead end check | **UNGUARDED** (critical) | Zero-machine farm gets `NO_CAPABLE_EQUIPMENT` from `plant_field`; contractor `plant`/`spray` immediate hire returns `HARNESS_ERROR` for an unregistered code. A contractor-only season cannot plant or spray. |
| Profit | **UNGUARDED** | Seed 1 reference still loses ~5.63M¢; no contractor-only driver or profitability floor exists. |

## Summary

The capacity-guard path is **not usable as a full-season alternate path**, but it is much closer than the sell-side v2 audit suggests. The contractor market is now state-derived and reputation-sensitive: crew-days booked into `state.scheduled.contractor_booking` items draw down the seeded weekly pool, and `get_machinery_status` publishes a live contractor quote block. Booking, capacity rejection, cancellation and till/harvest settlement are real mutations with observable numbers.

Two hard blockers remain. First, **planting and spraying are impossible without an owned machine**: `plant_field` fails with `NO_CAPABLE_EQUIPMENT`, and the new guard that rejects immediate contractor `plant`/`drill`/`spraying` returns `ENABLING_TOOL_REQUIRED`, a result code absent from `CANONICAL_TOOL_ERROR_CODES`, so the dispatcher converts a clean rejection into `HARNESS_ERROR`. Second, **cancellation economics are split**: the tool settles 25% via `contractorSpecPenaltyCents`, while the documented `cancellationPenaltyCents` computes 15% and is not used at settlement. Together with a wrong `nextAvailableWeek`, unguarded overlapping windows, and an owned-machine-only scheduler capacity view, the "honour quoted rates and non-overlapping windows" objective is only partly met.

What held: seeded pool/quote math and rate ceiling, contractor reputation changing quotes, once-only cancellation charging and capacity restoration, unique booking ids after cancellation, truck-slot bounds in the scheduler, and crop-work settlement for contractor harvest through `applyCropWorkOrderCompletion`.

## Document map

- [quote-and-book.md](quote-and-book.md)
- [capacity.md](capacity.md)
- [cancellation.md](cancellation.md)
- [reputation.md](reputation.md)
- [work-order-completion.md](work-order-completion.md)
- [dead-end-check.md](dead-end-check.md)
- [profit.md](profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)

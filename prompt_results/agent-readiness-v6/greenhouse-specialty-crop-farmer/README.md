# Prompt: The greenhouse / protected high-value crop farmer

Audit of `prompts/scenario-prompts/07-greenhouse-specialty-crop-farmer.md` against the current `src/` and `lat.md/` tree (2026-12-28). Source-first re-derivation; no `bun test`, no full check chain, no live model provider, and no fixed-seed dispatcher probe (no operator authorization).

## Verdict

**Partially functional**

- **Technical support:** every stage has a single registered, provider-visible tool surface with a plausible engine/Night/data path. The trace is complete enough to name defects rather than declare the enterprise absent.
- **Economic result:** **not re-probed.** The fixed-seed 365-day protected-cultivation margin is still unproven (GRH-01). Source arithmetic puts an upper bound on the protected yield channel that does not cover the greenhouse capital in one 365-day season at catalog prices.
- **Runtime result:** not re-probed (evidence class `source-verified` only). Source-verified defects are real regardless of a dispatcher run, but a source-only pass cannot certify that a 365-day dispatcher path reaches terminal state.

## Fixed persona configuration (recorded)

| Setting | Value |
|---|---|
| Seed | `"1"` (as used by the committed `docs/reference/scripted-year-baseline.json` `scenarioSeed`) |
| Ruleset | `standard` |
| Opening scenario | `buildStartingState` standard: leased `home_place_40` (40 acres), 10,000,000¢ starting cash, standard opening fleet, one 40-acre field |
| Horizon | 365 days, 4 phases/day |
| Probe state | not re-probed (no explicit operator authorization); no runtime claims made |

## Evidence summary

| Check | Result |
|---|---|
| Prompt source anchors | 26 checked, 26 present and exported |
| Anchors with no caller beyond declaration | 0 |
| Cited bits, `lat.md` paths/anchors | 16 checked, 0 unresolved |
| Stage deliverables | 6 of 6 stage documents written |
| Source-verified findings | 8 open (1 High carried, 2 High/Medium new, 4 Low/Medium new) plus 2 previously resolved halves acknowledged |
| Runtime-probed findings | none |

## Stage outcomes (source-verified)

| Stage | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|---|
| 1 Orientation | yes | yes | yes | yes | yes (minor GRH-09) | n/a | yes |
| 2 Capital/setup | yes | yes | yes | yes | yes (GRH-08) | yes | yes (GRH-01 economics) |
| 3 Transplants | yes | yes | **no on queued path (GRH-02)** | **no after prior crop (GRH-04)** | yes | yes | yes |
| 4 Planting/tending | yes | yes | yes | yes | yes | n/a | yes |
| 5 Harvest/postharvest | yes | yes | yes | yes | yes | yes | yes |
| 6 Sale/profit | yes | yes | yes | partial (GRH-10 outlet ceiling) | yes | yes | **unproven (GRH-01)** |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-orientation.md](01-orientation.md)
- [02-capital-setup.md](02-capital-setup.md)
- [03-transplants.md](03-transplants.md)
- [04-planting-tending.md](04-planting-tending.md)
- [05-harvest-postharvest.md](05-harvest-postharvest.md)
- [06-sale-profit.md](06-sale-profit.md)

## Evidence classes

- **source-verified** — read from the current tree in this pass.
- **committed-artifact** — read from a checked-in dated artifact (used only for the reference seed/scenario config; not treated as proof of today's behaviour).
- **runtime-probed** — none; no fixed-seed dispatcher probe was run.
- **historical** — prior audit leads only; not used to establish status.

## Resolved in the current tree (acknowledged, not re-reported)

- **GRH-03** — `manage_greenhouse action=status` projects `diseaseFactor` beside `stickyCount` (`src/farmbench/tools/registry/greenhouse.ts` status branch).
- **GRH-05** — `manage_greenhouse action=status` publishes `transplantAlerts` from `src/farmbench/engine/transplants.ts#transplantAlerts`.

## Method

- Read `lat.md/` non-test documents, `README.md`, and `CHANGELOG.md` first, then traced current source from `TOOL_REGISTRY` through availability, validation, handlers, engine mutation, scheduler/Night, observation, ledger, invariants and scoring.
- Every claim below is labelled `source-verified` unless explicitly marked otherwise.
- `src/`, tests, catalogs, config and `lat.md/` were not modified; `prior/` and `probes/` (if present) were left untouched.

# The bin-and-silo steward farmer — agentic readiness audit (v3, fresh)

## Scope

This folder audits one narrow strategy: a **stored-grain guardian** whose edge is conditioning — prepping and baiting bins, tracking wet-holding clocks, aerating toward equilibrium, and keeping stored grain sound until sale. The question is whether this narrow storage tech tree works end-to-end through the **public tool surface** over a 365-day seed-1 season. Contracts, hedging, dryer-fuel batches, elevator choice, bin-capital acquisition, home life, and succession are out of scope except where a storage decision directly changes them.

This is a genuine re-analysis of the **current** tree, not a copy of any v1/v2 folder (none exists for this scenario). Every finding was re-derived from current source and fixed-seed (`1`) dispatcher probes. Related v3 audits (`drydown-moisture-farmer`, `root-crop-storage-farmer`, `elevator-matrix-farmer`) and the v2 `root-crop-storage-farmer` findings were skimmed for context only; nothing was copied.

## Method

- Read every non-test `lat.md/*.md` doc plus root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), focusing on `lat.md/crop-operations#Hauling and storage`, `lat.md/land-water#Farm utilities`, `lat.md/marketing-channels#Elevator and freight`, `lat.md/machinery-labor#Inputs and upkeep`, `lat.md/tool-domains#Schema fallbacks`, `lat.md/tool-catalog#Markets and logistics`, `lat.md/agent-readiness`, `lat.md/simulation#Phase clock`, `lat.md/crops#Yield and harvest`, and `lat.md/finance#Night settlement`.
- Verified current source rather than trusting line numbers or claimed fixes in other audits.
- Adopted a seed-1 agent using `createRun` → `createSession` → `invokeTool` (Bun at `/workspace/.tools/bun`). Probes covered: tool discovery (`listTools` → 401 tools), `manage_storage prep_bin` / `aerate`, a storage-capacity/mixing check, and restored-state probes (via `restoreRun`) that advance wet-holding clocks, post notices, apply nightly shrink, and exercise a failed-bin spoilage path. No live model provider was used; no source files were modified.
- Cite `lat.md/<file>#<Section>` and `src/<path>:<line>` / `src/<path>#<symbol>`. All cited lines/symbols were checked against the current tree. "Probe" means reproduced through the dispatcher on seed 1; "code-read" means confirmed by direct source inspection.

## FRESH bottom line

**The storage mechanics are real, but the steward's conditioning edge is inert on the default run and its flagship action does not exist.** Bin prep genuinely mutates state (`manage_storage prep_bin` charged 2,500¢ and stamped `lastBinPrepDay`/`binBaited` in a seed-1 probe), wet-holding clocks genuinely advance (0→24→48→72 h over three nights) and post `WET_HOLDING_LIMIT` + `SILO_HEATING` notices, nightly shrink genuinely reduces inventory and posts a ledger entry, and intake genuinely enforces capacity and a 2-point moisture-spread mixing gate (`BIN_MOISTURE_SPREAD` in a probe). All of that is real state mutation, and all the named storage helpers in `src/farmbench/engine/storage-logistics.ts` exist.

What breaks **now**, on seed 1:

1. **HIGH — bin prep/bait does nothing on the default `standard` ruleset.** `market-system.ts:196-218` computes `prepGated = rulesetId === 'realism_v1'`; on standard the prep multiplier is forced to 1. Probe: a baited-prepped 5,000 bu lot and an unprepped 5,000 bu lot both shrank 5,000→4,985 over three nights; under `realism_v1` the prepped lot shrank only to 4,994. The persona's core edge is dead unless the operator opts into `realism_v1`.
2. **HIGH — there is no aeration tool.** `manage_storage` accepts only `estimate|prep_bin|enter_bin|dry|dry_batch|move` (`storage.ts:779-786`); `aerate` returns `VALIDATION_ERROR` (probe). `aerationEquilibriumMoisturePct`, `aeratedMoisturePct` (`drying.ts:368,386`) and `resolveAerationHumidity` (`harvest-moisture.ts:176`) have no live caller. "Aerating toward equilibrium" cannot be done through the public surface.
3. **MEDIUM — prep state is not observable.** No read tool exposes structures/fill/prep (no `get_storage_status`; `buildObservation` has no storage slice). Fill levels and holding clocks are visible via `get_inventory`, but `lastBinPrepDay`/`binBaited` are write-only.
4. **MEDIUM — documented mixing-loss and grade-aging helpers are dead** (`binMixingSpoilageShare`, `binGradeAfterMixing`); live commingling is a refusal gate plus a settlement dockage, and grain grade never ages in storage.
5. **MEDIUM — the failed-bin/silo shrink path is wired but dormant and immaterial** in the default opening (no grain_bin/silo infrastructure records), and the per-failed-bin step is +0.025%/night (rounds away at typical lot sizes).
6. **HIGH (still-open) — no profitable fixed-seed year.** Seed 1 reference is −5,634,594¢; no storage/steward driver, persona, or score band exists.

Post-v2/current fixes verified working: prep mutation + schema fallbacks, wet-holding clocks with notices, nightly shrink ledger posting, capacity and mixing gates, mycotoxin/grade settlement, enter-bin safety gate, and infrastructure inspect/repair tools. None of the items above are cosmetic blockers of the *mechanics*; they are blockers of the *conditioning strategy* being live and profitable.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| BS-01 | High | still-open | Bin-prep/bait spoilage benefit gated to `realism_v1`; inert on default standard seed-1 (probe-verified). |
| BS-02 | High | NEW | No `aerate` action/EMC tool; aeration-equilibrium helpers unwired. |
| BS-03 | Medium | NEW | Bin prep state (and per-structure fill) not exposed by any read tool or observation. |
| BS-04 | Medium | NEW | `binMixingSpoilageShare` / `binGradeAfterMixing` dead; live mixing is a gate + settlement dockage. |
| BS-05 | Medium | NEW | Grain stored-grade does not age; only root lots regrade; mycotoxin can force `sample` at sale. |
| BS-06 | Medium | NEW | Failed-bin/silo shrink path wired but dormant in opening and economically immaterial. |
| BS-07 | Medium | NEW | Wet-holding clocks only start at `store_grain`; starter 1,000 bu bin cannot hold a 40-acre lot. |
| BS-08 | High | still-open | No profitable fixed-seed year; no steward driver/persona/score band (−5,634,594¢ seed 1). |
| BS-09 | Low | NEW | No enabling tool / advance warning for wet-limit, silo-heating and mycotoxin `sample` risk. |
| F-01 | — | FIXED | `prep_bin` mutates bin state and posts cost (probe: 2,500¢, 2 owner hours). |
| F-02 | — | FIXED | Wet-holding clocks advance; `WET_HOLDING_LIMIT` + `SILO_HEATING` notices fire (probe). |
| F-03 | — | FIXED | Night shrink reduces quantity/value and posts a balanced ledger entry. |
| F-04 | — | FIXED | Capacity + 2-point moisture-spread mixing gate enforced at intake (probe). |
| F-05 | — | FIXED | Mycotoxin and grade affect settled sale value; elevator rejects severe-moisture lots. |
| F-06 | — | FIXED | Infrastructure inspect/repair tools reachable; failed assets surfaced by `get_infrastructure_status`. |

## Document map

| Document | Stage / scope |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Bin/silo inventory and condition: prep state, fill levels, holding clocks |
| [stage-2-preparation.md](stage-2-preparation.md) | Prepped vs baited multipliers and their costs |
| [stage-3-intake.md](stage-3-intake.md) | Capacity bounds, commingling/mixing losses, intake discipline |
| [stage-4-holding.md](stage-4-holding.md) | Wet-holding clocks, silo heating, aeration/equilibrium |
| [stage-5-failure-interaction.md](stage-5-failure-interaction.md) | Failed bins/silos raising nightly shrink via the power/infrastructure seam |
| [stage-6-quality-aging.md](stage-6-quality-aging.md) | Stored-grade aging and its effect on settled sale value |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed 365-day reward for watched storage vs neglect |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, exact file/symbol fixes, status |

## Severity legend

- **High** — silently destroys the persona's core edge or makes the conditioning strategy unreachable on the default run.
- **Medium** — degraded information, dead/dormant mechanics, or a workaround-heavy path; core loop still runs.
- **Low** — advisory residual with a functioning workaround.
- **FIXED** — finding re-derived against current source and seed-1 probe; no fix required now.
- **Status:** `NEW` = first found in this v3 audit and open; `still-open` = known cross-persona gap needing external data or a product decision; `FIXED` = verified resolved/working now.

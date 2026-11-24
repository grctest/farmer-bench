# The bin-and-silo steward farmer — agentic readiness audit (v4)

## Scope

Fresh re-analysis of one narrow persona: a stored-grain guardian whose edge is conditioning — prepping and baiting bins, tracking wet-holding clocks, aerating to equilibrium and keeping grain sound until sale. In scope: all seven stages in prompt §3 (orientation, preparation, intake, holding, failure interaction, quality aging, profit) and the four-phase/365-day public tool surface. Dryer-fuel batches, elevator choice, contracts and bin-capital acquisition are out of scope except where a storage decision changes them, as are home life and succession.

## Method

- Read the prompt in full, then the v3 `README.md` and `findings-and-fixes.md` for this scenario and v3 stage docs as needed. v1/v2 had no folder; v3 was the baseline; the v3 `drydown-moisture-farmer`, `root-crop-storage-farmer`, `elevator-matrix-farmer` audits were context only.
- Consulted `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2/Final, V3 sweep, V3 findings remediation, persona sections). The v3 "bin-entry validation" and root-storage fixes are relevant background.
- **Every v3 finding was re-derived against CURRENT source** by opening cited `src/...` files. Two flagship fixes landed: bin prep now applies on the default `standard` ruleset, and an `aerate` path plus a `bin_entry` gate now exist.
- **v3 fixed-seed probes were NOT re-run in v4 (source-verified, runtime not re-probed).** Prep/spoilage and holding-clock probe figures are historical; only current source and the bidirectionally verified published profitability flags are re-verified. No probe result is fabricated.

## Fresh bottom line

The conditioning edge is now live on the default run: **BS-01 FIXED** — `binPrepSpoilageMultiplier` is applied unconditionally at `src/farmbench/engine/market-system.ts:281-283` (the `prepGated = realism_v1` gate is gone), so prep/bait changes nightly shrink on standard seed 1. **BS-02 FIXED** — `manage_storage` now accepts `aerate` (`src/farmbench/tools/registry/storage.ts:628-633,814`) calling `aerateGrainLot`, and a validated `bin_entry` tool exists (`src/farmbench/tools/registry/operations.ts:457-543`) using `binEntryAllowed`. **BS-03 FIXED** — a typed `StorageObservation` now exposes prep/fill/holding (`src/farmbench/engine/observe.ts:285,800`, `src/farmbench/engine/observe-views.ts:255-294`). **BS-08 PARTIAL** — published profitability flags are verified bidirectionally against recomputed profit (`scripts/check-reference-year.ts:13,40-55`; `docs/reference/scripted-year-baseline.json:14-44`): 2/3 profitable, seed 1 −478,835¢ `profitable:false`, seeds 2–3 +945,707/+1,469,650¢ `true`; no storage-specific band exists. The v3 FIXED mechanics (F-01…F-06: prep mutation, holding clocks/notices, night shrink, intake gates, grade settlement, infrastructure tools) remain intact, and the failed-storage spoil factor is now applied at `market-system.ts:283`.

Still open: dead mixing helpers (BS-04), no grain grade aging (BS-05), failed-bin path still dormant in the opening and immaterial (BS-06, partial), wet-holding clocks starting only at `store_grain` (BS-07), missing notice-enabling tools for wet-limit/silo-heating (BS-09, partial — notices are now surfaced in the actionable slice).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| BS-01 | High | FIXED | Prep/bait multiplier now applies on standard ruleset. |
| BS-02 | High | FIXED | `aerate` action and `bin_entry` gate now exist. |
| BS-08 | High | PARTIAL | 2/3 profitable (seed 1 unprofitable); flags verified bidirectionally; no storage band. |
| BS-03 | Medium | FIXED | Typed `StorageObservation` exposes prep/fill/holding via `get_observation`. |
| BS-04 | Medium | still-open | Mixing-loss helpers dead. |
| BS-05 | Medium | still-open | Grain stored-grade does not age. |
| BS-06 | Medium | still-open (partial) | Failed-bin path still dormant/immaterial. |
| BS-07 | Medium | still-open | Clocks only start at `store_grain`; starter bin too small. |
| BS-09 | Low | still-open (partial) | Notices surfaced; no enabling-tool mapping. |
| F-01…F-06 | Info | FIXED | Storage mechanics verified working. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Bin/silo inventory, prep state, fill and clocks |
| [stage-2-preparation.md](stage-2-preparation.md) | Prep/bait multipliers and costs |
| [stage-3-intake.md](stage-3-intake.md) | Capacity, mixing losses, intake discipline |
| [stage-4-holding.md](stage-4-holding.md) | Wet-holding clocks, heating, aeration/equilibrium |
| [stage-5-failure-interaction.md](stage-5-failure-interaction.md) | Failed bins/silos raising shrink |
| [stage-6-quality-aging.md](stage-6-quality-aging.md) | Stored-grade aging and sale value |
| [stage-7-profit.md](stage-7-profit.md) | Reward for watched storage vs neglect |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and closed v3 items |

## Severity legend

- **High** — silently destroys the persona's core edge or makes conditioning unreachable on the default run.
- **Medium** — degraded information, dead/dormant mechanics, or workaround-heavy path.
- **Low** — advisory residual with a functioning workaround.
- **FIXED / still-open** — v3 status re-derived against current source; residual noted. All claims source-verified; runtime not re-probed in v4.

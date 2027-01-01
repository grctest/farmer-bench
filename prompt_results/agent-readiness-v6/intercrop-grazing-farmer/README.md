# Prompt: The intercrop-grazing farmer

Static, source-first audit of `prompts/scenario-prompts/60-intercrop-grazing-farmer.md`.
Re-derived from the current tree on 2026-12-29. No runtime probe was executed (no
operator authorization was supplied), so no claim below is `runtime-probed`.

## Overall verdict (post-remediation, 2026-12-31)

**Fully functional** at the source and targeted-test level for the intercrop-grazing
seam. Every open finding in scope (`F-60-01`..`F-60-14`) was implemented at the root
cause and covered by regression tests; `M-60-1` and `C-60-1` remain resolved.

- **Technical support: fully functional.** Grazing units are consistent (total kg ↔
  kg/ha), feed is capped at actual herd intake, manure returns once, companion rest
  regrows from weather/soil, cover_mix depletion survives agronomy, termination credit
  is biomass-scaled and one-time per crop year, refusal codes and alerts name the
  correct enabling tool, and the observation/status reads publish companion state.
- **Economic result: no NAV mint.** For the 40 ac clover / 10 beef cow / 30 day path,
  seed costs 128,000 c, graze labor prices total kg, and the feed reserve credits only
  the 3,600 kg the herd can eat (108,000 c nominal) — net NAV change is negative rather
  than minted. A full 365-day fixed-seed dispatcher run was not executed in this
  remediation pass, so a full-season persona-profitability claim is not made.

### Post-remediation stage status

| Stage | Status | Evidence |
|---|---|---|
| 1. Orientation | Fully functional | `intercrop` summary + `forageKgHa` published by observation and `get_field_status`; alerts name `plant_intercrop`, `graze_cover_crop`, `terminate_intercrop`, `terminate_crop` |
| 2. Planting | Fully functional | engine-priced seed, one active companion, forage set not added, stale ceiling cleared |
| 3. Grazing | Fully functional | total-kg math, intake-capped feed, ruminant gate, day-by-day regrowth, regime-aware weather gate |
| 4. Termination | Fully functional | biomass-scaled N credit, once per crop year, response exposes credit/residue, direct path distinct from `terminate_crop` |
| 5. Herd accounts | Fully functional | feed reserve / manure / soil N coherent, no area-scaled inflation |
| 6. Cash-crop interplay | Fully functional | competition only in early cash-crop stage; one N authority; rye immobilization wired into corn N reads |
| 7. Profit | Fully functional (source + targeted tests) | no NAV mint; repeat cycle works; full 365-day run not executed here |

### Post-remediation findings status

| Id | Severity | Status |
|---|---|---|
| F-60-01 | Critical | Implemented and verified |
| F-60-03 | High | Implemented and verified |
| F-60-06 | High | Implemented and verified |
| F-60-05 | Medium | Implemented and verified |
| F-60-07 | Medium | Implemented and verified |
| F-60-08 | Medium | Implemented and verified |
| F-60-02 | Low | Implemented and verified |
| F-60-04 | Low | Implemented and verified |
| F-60-09 | Low | Implemented and verified |
| F-60-10 | Low | Implemented and verified |
| F-60-11 | Low | Implemented and verified |
| F-60-12 | Low | Implemented and verified |
| F-60-13 | Low | Implemented and verified |
| F-60-14 | Low | Implemented and verified |

See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) for per-finding
files/symbols, test evidence and intentional behavior changes, and
[verification.md](verification.md#remediation-verification-2026-12-31) for exact commands.

## Pre-remediation audit snapshot (2026-12-29)

The original audit below is preserved verbatim as dated evidence. Its verdicts and
statuses describe the tree before the remediation above; the stage documents are also
pre-remediation evidence.

**Partially functional**

- **Technical support: partially functional.** The four tools are registered, provider-visible,
  phase-correct and dispatch through closed schemas into real engine mutations; orientation and
  direct termination work, and the graze path executes. However the graze→rest→re-graze→terminate
  loop is not repeatable (F-60-03: companion paddocks never regrow), conversions between total kg
  and kg/ha are wrong and mint NAV (F-60-01), and a whole-field `cover_mix` stand can be re-grazed
  from re-derived biomass (F-60-06). Effectiveness and repeatability therefore fail.
- **Economic result: not established / distorted.** Source-derived arithmetic shows the seam is
  nominally very profitable, but almost all of that profit is untaxed NAV inflation from
  `feedReserveValueCents` and inflated manure/N (F-60-01), not production economics. This does not
  establish persona profitability and was not runtime-probed.

### Pre-remediation headline findings

| Id | Severity | Summary |
|---|---|---|
| F-60-01 | Critical | `grazeCoverCrop` mixes total kg with kg/ha and credits free forage into `feedReserveValueCents`, minting NAV and overstating manure/N by the field's hectares |
| F-60-03 | High | Companion rest calls `restPaddockGrowth` with `rainMm: 0`, so grazed cover never regrows; the "wait for regrowth" alert is unreachable |
| F-60-06 | High | Whole-field `cover_mix` biomass is re-derived by agronomy every tick, restoring grazed forage; `terminate_cover` + companion can double-bank N |
| F-60-05 | Medium | `terminate_intercrop`'s bound-work-order branch is dead and returns `UNKNOWN_FIELD` for a field with no companion |
| F-60-07 | Medium | Alert and availability predicates mislead: `intercropAlerts` names `terminate_intercrop` for a cover only, and `graze_cover_crop` is offered on non-ruminant flocks |
| F-60-08 | Medium | Companion termination pays a fixed per-profile N credit independent of standing biomass and resets the "one-time" guard on replant |
| F-60-02 | Low | Companion termination is a second N-credit authority and skips `cerealRyeImmobilizationPenaltyLbAc` (still open per prior notes) |
| F-60-04 | Low | `get_intercrop_status` reports alerts as a count only (L-60-1r) |

`M-60-1` (cover-ready alert now published with `requires: terminate_intercrop`) and `C-60-1`
(standing companion can now be terminated directly) were re-checked against source and are
**resolved** in the current tree; see [stage-4-termination.md](stage-4-termination.md).

## Run context recorded for this audit

| Field | Value |
|---|---|
| Fixed seed | `1` (would be passed to the public dispatcher; not executed) |
| Ruleset id | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario/state | `src/farmbench/engine/scenario.ts#buildStartingState` — 1 field `F-001` (40 ac), 1 layer flock `H-001`, 60 head, `$100,000` opening cash |
| Active domains at opening | `farm`, `livestock`, `machinery`, `storage` (`active-domains.ts#activeDomains`) |
| Horizon | 365 days (`yearIndex` 0, `day` 1..365, 4 phases/day) |
| Opening ruminant herd | none — `H-001` is `layer`; `graze_cover_crop` requires a ruminant, so a `buy_livestock` purchase is a prerequisite |
| Probe status | not runtime-probed (optional minimal dispatcher probe was not authorized) |

## Evidence legend

- **source-verified** — read directly from current `src/`/`lat.md/` and re-derived here.
- **committed-artifact** — persisted file/test/artifact already in the repo.
- **runtime-probed** — none in this report.
- **historical** — prior report IDs retained for continuity only.

## Report contents

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-planting.md](stage-2-planting.md)
- [stage-3-grazing.md](stage-3-grazing.md)
- [stage-4-termination.md](stage-4-termination.md)
- [stage-5-herd-accounts.md](stage-5-herd-accounts.md)
- [stage-6-cash-crop-interplay.md](stage-6-cash-crop-interplay.md)
- [stage-7-profit.md](stage-7-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method (pre-remediation audit)

- Read the required `lat.md/` design docs, `README.md` and `CHANGELOG.md` first, then current
  `src/` owners of every named symbol.
- Traced registry → `availableToolsForState`/`exportToolSchemas` → `validateToolArgs`/`invokeTool`
  → handler → engine mutation → Night/settlement → observation → ledger/NAV → invariants.
- Every material claim is labelled with an evidence class; source arithmetic is labelled
  `source-verified (arithmetic)` and is not a runtime-success claim.
- No source, test, catalog, config or `lat.md/` file was modified. `prior/` and `probes/` were left
  untouched.

## Remediation method (2026-12-31)

- Re-read the report folder, the scenario prompt, `lat.md/crops.md`, and the current owners of
  every cited symbol before editing.
- Fixed the engine/handler at the root cause, added regression tests for each finding, updated
  the stale tests to the corrected contract, and updated only the `lat.md/crops.md` claims made
  false by the implementation.
- Verified with targeted unit tests, `bunx biome check` on touched files and `lat check`.
  No full suite, directory sweep, build or golden regeneration was run.


# Prompt: The strictly crops-only farmer

Source audit of `prompts/scenario-prompts/03-crops-only-farmer.md`, re-derived against the
current tree on 2026-12-28.

## Verdict

**Partially functional**

- **Technical support**: the crops-only loop (orientation, input purchase, work orders,
  scouting/tending, harvest/storage, elevator/spot sale) is exposed, reachable and executed
  by current source. Three defects block a clean full-season crop run: a Critical zone
  mismatch in the crops-only lifecycle driver after CRO-03 turned zones on in standard runs
  (`CRO-05`), and two High sale-path gates in `sell_spot` (`CRO-06`) plus a Medium
  redirect drift (`CRO-07`). Two Medium/Low visibility defects follow (`CRO-08`, `CRO-09`).
- **Economic result**: **not demonstrated**. There is no fixed-seed crops-only margin; the
  committed scripted baseline loses money on seeds 1-3, and the `crops_only` driver band is
  rebased to a 0.30 floor with a comment that a 365-day crops-only year settles near 0.35x
  opening NAV (`CRO-01`). Generic reference profitability does not establish persona
  profitability.
- **Runtime**: not re-probed. No fixed-seed dispatcher probe was run because operator
  authorization was not supplied; runtime success is not claimed.

## Fixed frame used for reasoning

| Parameter | Value | Note |
|---|---|---|
| Seed | not executed | static audit; no probe |
| Ruleset | `realism_v1` (single mode) | `resolveRunConfig` stamps it for every difficulty |
| Difficulty | `standard` | starting capital 10M cents |
| Opening scenario | standard opening, 40 ac F-001 | two zones and `gridRef` since CRO-03 |
| Horizon | 365 days (4 phases/day, 1,460 ticks) | plus optional multi-year repeat |
| Livestock | none (crops-only persona) | apiary/orchard tools out of scope |

## Evidence classes

- `source-verified` — read from current `src/` (and docs for intent) on 2026-12-28.
- `committed-artifact` — checked-in JSON/plan output such as
  `docs/reference/scripted-year-baseline.json`.
- `runtime-probed` — none in this pass.
- `historical` — prior audit notes used only as leads.

## Findings at a glance

| ID | Severity | Status | Summary | Evidence |
|---|---|---|---|---|
| CRO-01 | High | open | No fixed-seed crops-only margin; reference driver loses money on seeds 1-3 | committed-artifact + source |
| CRO-03 | — | resolved | Zone truth is live in standard runs (`attachRealismZonesToField` at opening) | source-verified |
| CRO-04 | — | resolved | Seed is not consumed before binding; opportunity slice reserves a persona-critical slot | source-verified |
| CRO-05 | Critical | open | `cropsOnlyOpeningState` clones 40-ac zones onto two 20-ac fields -> grid tick throws | source-verified (arithmetic) |
| CRO-06 | High | open | `sell_spot` lien/hold/preflight resolves a different lot than settlement when no `lotId` | source-verified |
| CRO-07 | Medium | open | `cropSaleRedirectFor` picks the redirect unit from `lots[0].unit` | source-verified |
| CRO-08 | Medium | open | Dead `enablingTool` ids in the crop loop (`sell_grain`, `sign_forward_contract`, `dry_batch`, `reschedule`) | source-verified |
| CRO-09 | Low | open | 7-day harvest-moisture forecast ignores `state.climate` while settlement reads it | source-verified |

## Report contents

- [verification.md](verification.md) — method, anchors, arithmetic proofs, blockers
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regressions
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-acquisition.md](stage-2-acquisition.md)
- [stage-3-work-orders.md](stage-3-work-orders.md)
- [stage-4-tending.md](stage-4-tending.md)
- [stage-5-harvest-and-storage.md](stage-5-harvest-and-storage.md)
- [stage-6-marketing.md](stage-6-marketing.md)
- [stage-7-profit.md](stage-7-profit.md)

## Method notes

- Every stage document carries an evidence matrix tying the public tool/action and schema,
  availability predicate, handler, engine mutation, scheduler/Night caller, persisted state
  and invariant, observation/alert, ledger/NAV settlement, exact source symbol and evidence
  class together.
- `prior/` and `probes/` were not present and were not created or touched.
- No `src/`, test, catalog, config or `lat.md/` file was modified.

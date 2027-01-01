# Prompt: The strictly crops-only farmer

Source audit of `prompts/scenario-prompts/03-crops-only-farmer.md`, re-derived against the
current tree on 2026-12-28.

## Verdict

**Technical loop implemented and verified; fixed-seed economic artifact blocked.**

- **Technical support**: all six open defects from the original audit were addressed.
  `CRO-05`, `CRO-06`, `CRO-07`, `CRO-08` and `CRO-09` are **implemented and verified** by
  targeted regression tests (`tests/unit/agent-readiness-v6-crops-only-farmer.test.ts`):
  the crops-only split opening fields now carry their own zone truth, `sell_spot` resolves
  one exact lot for the lien/hold/preflight/settlement path, mixed-unit crop redirects name
  both routes, every crop-loop `enablingTool` resolves to a registered tool, and the
  seven-day harvest-moisture forecast reads `state.climate`.
- **Economic result**: **blocked**. The fixed-seed crops-only reference artifact
  (`docs/reference/crops-only-baseline.json`, seeds 1-3, 365 days) could not be computed in
  this environment: the 365-day driver executes 1,460 ticks and each tick is dominated by
  per-cell `cellDelta` RNG hashing (measured ~4-6 s/tick on the shared sandbox CPU). The
  wiring is complete and verifiable: `cropMarginSummary` exposes ledger-derived margin
  decomposition, `DRIVER_BANDS.crops_only` names `scripts/crops-only-reference.ts` as its
  provisional `provisional-interim` loss-guard generator, and the generator writes the
  committed artifact when run without the throttled environment. `CRO-01` is therefore
  recorded as **Blocked** with this exact evidence in `findings-and-fixes.md`.
- **Runtime**: the targeted regression suite ran and passed (10 tests); the full 365-day
  seeded driver run was stopped per operator instruction and is not claimed.

### Original audit snapshot (2026-12-28, retained for history)

The source audit on 2026-12-28 recorded **Partially functional**: three defects blocked a
clean full-season crop run (`CRO-05` Critical zone mismatch in `cropsOnlyOpeningState`,
`CRO-06` High `sell_spot` lot-resolution mismatch, `CRO-07` Medium redirect drift), two
Medium/Low visibility defects (`CRO-08`, `CRO-09`), and no fixed-seed crops-only margin
(`CRO-01`). That snapshot is superseded by the current status above; the evidence sections
below are preserved unchanged.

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

Current statuses (2026-12-31): CRO-05/06/07/08/09 implemented and verified; CRO-01 blocked (generator wired, full run unavailable here). Original 2026-12-28 audit rows follow.

| ID | Severity | Status (2026-12-28 audit) | Summary | Evidence |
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

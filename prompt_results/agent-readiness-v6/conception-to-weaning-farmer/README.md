# The conception-to-weaning farmer — agentic readiness audit

Audit of FarmBench for the narrow **calf-crop maximiser** strategy: conception
probability → gestation → calving/dystocia → colostrum → weaning → saleable head,
judged through the public tool surface over a full 365-day season.

Prompt: `prompts/scenario-prompts/90-conception-to-weaning-farmer.md`.
Report date: 2026-12-29. Source revision: current working tree (`src/` + `lat.md/`).

## Overall verdict (post-implementation, 2026-12-30)

**Fully functional (technical support, source-verified and regression-tested).
Economic result: not established.**

- **Technical support — fully functional.** All ten audit findings F-01..F-10
  are implemented and covered by targeted regression tests: young-stock age
  reads the persisted birth stamp (weaning, `growth_curve`, rebreeding),
  `manage_livestock` advertises `wean`/`wean_calves`/`lambing_prep`, the closed
  provider schema admits the breeding/shelter/lambing levers, the timed-AI
  description matches `SYNC_PROTOCOLS`, `give_colostrum` is herd-gated,
  `send_to_processing` reads the `head` alias, a 7-day assist-window alert
  fires, stale `forecastOnly` calving rows are retired, and `weanedHead` is
  invariant-bounded.
- **Economic result — not established.** No fixed-seed public-dispatcher probe
  was run (no operator authorization). Source-derived arithmetic still shows a
  freshly bred cow cannot complete the full chain inside one 365-day horizon
  (`283` gestation + `180` minimum wean age = `463` days); the documented and
  tested scenario workaround is a pre-bred purchase (`buy_livestock` with
  `daysBred`, e.g. 270 → calving day 13 → wean day 193) or sheep/swine.
  Profitability of this persona is neither proven nor refuted.

## Original audit verdict (2026-12-29, pre-implementation)

**Partially functional.**

- **Technical support — partially functional (source-verified, not runtime-probed).**
  Conception (AI/natural + timed-AI sync), gestation, calving (assisted and
  unassisted), colostrum/neonatal mortality, and the unified sale gate are all
  wired through live Night/tool paths. The **weaning gate is a core-loop
  blocker** for a real purchased herd after an unassisted Night calving: the
  herd's young-stock age is read from the dam clock (`HerdState.daysSinceBirth`)
  while the tick stores the birth date on the `colostrum` seam and deliberately
  no longer rewrites `daysSinceBirth` at calving. `manage_livestock action=wean`
  and `wean_calves` are also unadvertised in `MANAGE_LIVESTOCK_ACTIONS` and the
  tool description. See [findings-and-fixes.md](findings-and-fixes.md) F-01/F-02.
- **Economic result — not established.** No fixed-seed public-dispatcher probe
  was run (no operator authorization). Source-derived arithmetic shows a
  freshly bred cow cannot complete the full chain inside one 365-day horizon
  (`283` gestation + `180` minimum wean age = `463` days), so only a pre-bred
  purchase (or sheep/swine) can reach weaned head in the season. Profitability
  of this persona is neither proven nor refuted; no generic reference-year
  profitability is claimed for it.

## Evidence basis and target configuration

| Field | Value |
|---|---|
| Evidence classes used | `source-verified` (everything new); `historical` only for re-audit guard items; no `committed-artifact` dependency; no `runtime-probed` claims |
| Seed (planned) | `--seed 1` |
| Ruleset | `realism_v1`, livestock detail `individual` (`resolveRunConfig`) |
| Opening scenario | `buildStartingState(catalog)` — one 60-head layer herd, no cattle/livestock for this strategy until purchased |
| Horizon | 365 days / 4 phases per day / 1,460 ticks |
| Runtime probe | **Not re-probed** (no operator authorization) |

## Post-implementation stage results (2026-12-30)

| Stage | Verdict | Headline |
|---|---|---|
| 1. Orientation | Fully functional | `get_herd_status`/`inspect`/`growth_curve`/`reserves` expose herd state; young-stock age comes from the birth stamp (F-01); `give_colostrum` is herd-gated (F-06) |
| 2. Conception | Fully functional | `breed` API schema exposes heat/tank/technician/sire levers (F-03); `schedule_sync_protocol` description matches `7/10/14-day` AI dates (F-04) |
| 3. Gestation | Fully functional | `advanceHerdGestation` remains birth authority; resolved `forecastOnly` rows retire (F-09); 463-day horizon documented (F-05) |
| 4. Calving | Fully functional | Dystocia inputs shared; 7-day assist-window alert fires with `enablingTool=manage_livestock` (F-08); unassisted calving no longer hides the weaning clock (F-01) |
| 5. Neonatal | Fully functional | Two-day colostrum window, reserve/head integrity, missed calves, copper withdrawal and neonatal mortality unchanged; `lambing_prep` advertised (F-02); C-01 re-verification passes |
| 6. Weaning & sale gates | Fully functional | `wean`/`wean_calves` advertised (F-02); birth-stamp age/weight gate (F-01); `send_to_processing` reads `head` (F-07); `weanedHead` invariant-bounded (F-10) |
| 7. Profit | Economic result not established | No fixed-seed run; pre-bred purchase fixture reaches weaning inside 365 days, fresh breeding still needs 463 days (F-05) |

## Original audit stage results (2026-12-29, pre-implementation)

| Stage | Verdict | Headline |
|---|---|---|
| 1. Orientation | Partially functional | `get_herd_status` / `inspect` / `growth_curve` / `reserves` expose species, condition, health, reserves, breeding days, dystocia risk and colostrum; young-stock age is wrong after unassisted calving (F-01); `give_colostrum` is visible before ownership (F-06) |
| 2. Conception | Fully functional (source) | `breed` natural/AI + `schedule_sync_protocol` + `advanceReproductionNight` are wired; breed inputs missing from provider schema (F-03); sync tool description wrong about timing (F-04) |
| 3. Gestation | Fully functional (source) | `advanceHerdGestation` on Night is the birth authority; forecast `parturition` row is consistent with `BREEDING_WINDOWS`; `forecastOnly` is never removed and can go stale (F-09) |
| 4. Calving | Partially functional | `dystociaAtCalving`, `assist_birth`, unassisted risk all use the same persisted inputs; no assist-window alert (F-08); unassisted calving breaks later weaning (F-01) |
| 5. Neonatal | Fully functional (source) | Two-day colostrum window, reserve/head integrity, missed calves, copper withdrawal and `dailyMortality`/`colostrumMortalityInputs` neonatal mortality all trace to live tick; C-01 re-verification passes |
| 6. Weaning & sale gates | Partially functional | Weaning unreachable for standard purchased cow herd after unassisted calving (F-01) and unadvertised (F-02); sale gates are identical across `sell`, `sell_product`, `send_to_processing`, `process_livestock`; `send_to_processing` "or head" claim is false (F-07) |
| 7. Profit | Not verifiable (source) | No fixed-seed run; breed-to-wean bovine chain exceeds the 365-day horizon for fresh breeding (F-05); second cycle impossible for cows |

## Report contents

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-conception.md](stage-2-conception.md)
- [stage-3-gestation.md](stage-3-gestation.md)
- [stage-4-calving.md](stage-4-calving.md)
- [stage-5-neonatal.md](stage-5-neonatal.md)
- [stage-6-weaning-and-sale-gates.md](stage-6-weaning-and-sale-gates.md)
- [stage-7-profit.md](stage-7-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method notes

- Docs read first: every non-test Markdown file directly under `lat.md/` (excluding
  `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`.
- Findings were derived from current source, not from prior `agent-readiness*`,
  `code-quality*` or sales/environmental reports.
- No source, test, catalog, config or `lat.md/` file was modified.
- Re-audit guard: `C-02` (`calvingDue.dueDay`/`dueYearIndex` with `forecastOnly`)
  is confirmed present; `C-01` (removed `mortalityCheck` shim) is re-verified as
  resolved — no `mortalityCheck` symbol remains and live neonatal mortality runs
  only through `dailyMortality` + `colostrumMortalityInputs`.

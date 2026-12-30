# Prompt: The manure-storage-weather farmer

Audit report for `prompts/environmental-prompts/59-manure-storage-weather-farmer.md`.
Re-derived from current source and fixed-seed dispatcher probes on 2026-12-29.
No live model provider was called; every runtime claim uses seed 1 through
`createRun` → `createSession` → `invokeTool` and the Night `finance` system.

## Verdict

**Ready — the fill / haul / export / compost loop is exposed, reachable and settles
real cash, and all findings from the 2026-12-29 audit are implemented in current
source (see the Implementation status table in `findings-and-fixes.md`).**

- Technical support: every anchor the prompt cites and every post-remediation symbol it
  names resolves against the current `src/` and matches the `lat.md` docs.
  `registerManureFacility`, `dailyManureKg`, `advanceManureStorageNight`, `haulManure`,
  `applyFinishedCompost`, `repairManureFacility`, `manureSnowCoverCm`,
  `manureStorageToolEntries`, `dailyWeather`, `mmpCadenceStatus` all have live callers,
  not just a declaration.
- Runtime support: six fixed-seed probes under `probes/` (stored evidence from the
  audit) plus the targeted regressions in `tests/unit/manure-weather-readiness.test.ts`
  verify the implemented fixes: the snow-covered winter branch is reachable, windrows
  keep their producing species after the herd pool drains, status returns full alert
  objects and winter/setback gates, apply returns settlement detail, the opening
  house setback clears 90 m, facilities can be repaired, compost is mass-priced, and
  both application paths read the same climate-aware field weather.
- The post-remediation notes are confirmed: the even fill split, the missing status
  fields and the hardcoded weather seed are resolved, and the remaining alert-message
  caveat (F-03) is now closed.

### Findings that mattered for a profitable year

1. **[High — fixed] Snow-covered winter-spread branch** now fires through
   `manureSnowCoverCm` at the calibrated 10 cm minimum on both application paths.
2. **[Medium — fixed] Windrow feedstock species** is stamped on the facility at fill
   time, so a drained herd pool no longer falls back to beef.
3. **[Medium — fixed] Agent-facing reads** return full alert objects, the winter gate,
   per-field setback state, freight bounds and full apply settlement detail.
4. **[Medium — fixed] Opening house setback** derives 90 m from a `home_yard` parcel
   (120 m otherwise), clearing `MANURE_SETBACK_M.houseM`.
5. **[Medium — fixed] Manure-facility repair** is exposed as `manage_manure action=repair`,
   priced from the stamped registration basis and reflected in NAV.
6. **[Low — fixed] `dailyManureKg`** uses the shared calibrated species mapping and
   `apply_manure` reads `weatherForField`; windrow compost is priced from applied mass.
7. **[Info — documented] Export economics** remain a calibration fact; status now
   publishes freight rate and truckload bounds plus the settled lot id on sale.

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Symbol + logic read in current `src/` and matching `lat.md` docs | all stages |
| `runtime-probed` | Executed fixed-seed dispatcher probes; outputs stored in `probes/` | stages 1–6 |

## Report contents

- [README.md](README.md) — this index
- [01-orientation.md](01-orientation.md) — capacity, freeboard, fill fraction, MMP cadence, turn-due
- [02-accrual-and-single-debit.md](02-accrual-and-single-debit.md) — per-head accrual and double-debit check
- [03-night-effects.md](03-night-effects.md) — overflow fine and compost cure labour
- [04-compost-gates.md](04-compost-gates.md) — setback/winter gates and the state-issued variance
- [05-export.md](05-export.md) — haul settlement and the retired bulk lot
- [06-season-profit.md](06-season-profit.md) — 365-day season: control vs export vs compost
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchors, probes and evidence map

## Key probes (fixed seed 1)

| Probe | Purpose | Output |
|---|---|---|
| `probes/probe-orientation-status.seed1.ts` | Stage 1: `manage_manure status` fields and alert shape vs observation | `probes/probe-orientation-status.seed1.out` |
| `probes/probe-accrual-single-debit.seed1.ts` | Stage 2: daily accrual, single application debit, no Night re-debit | `probes/probe-accrual-single-debit.seed1.out` |
| `probes/probe-night-effects.seed1.ts` | Stage 3: overflow fine once, compost cure labour and cure state | `probes/probe-night-effects.seed1.out` |
| `probes/probe-compost-gates.seed1.ts` | Stage 4: setback/winter gates, caller boolean rejected, state variance lifts | `probes/probe-compost-gates.seed1.out` |
| `probes/probe-export.seed1.ts` | Stage 5: haul sale, settled lot, bulk-sale retire, 24-haul cap | `probes/probe-export.seed1.out` |
| `probes/probe-profit.seed1.ts` | Stage 6: 365-day control / export / compost season on the public tools | `probes/probe-profit.seed1.out` |

## One-line findings

| # | Severity | Finding | Status |
|---|---|---|---|
| F-01 | High | Snow-covered winter-spread branch is unreachable: 5 cm proxy vs 10 cm threshold (0 days/year) | Fixed |
| F-02 | Medium | Compost windrow feedstock species falls back to beef after the herd pool drains | Fixed |
| F-03 | Medium | `manage_manure action=status` returns alert ids only (no message/severity/enablingTool) | Fixed |
| F-04 | Medium | `manage_manure action=apply` returns only `{id}`; efficacy, nutrients and cost are hidden | Fixed |
| F-05 | Medium | Opening field F-001 is 25 m from the house against a 90 m setback → permanent breach | Fixed |
| F-06 | Medium | Manure-storage facility condition decays with no repair path | Fixed |
| F-07 | Low | `dailyManureKg` maps feedlot / swine_nursery / swine_sow herds to the wrong calibrated baseline | Fixed |
| F-08 | Low | Compost application costs 4,200 c/acre flat; the 100 kg windrow path is a net loss in a bare field | Fixed |
| F-09 | Low | `apply_manure` winter weather ignores the climate regime; compost uses `weatherForField` | Fixed |
| F-10 | Info | `manage_manure` is absent from the `lat.md` tool catalog/plumbing docs | Fixed |
| F-11 | Info | At the opening layer scale the export loop is roughly breakeven (one 500 kg sale, 1,075 c net) | Documented + observability added |

## Method

- Read `README.md` and the non-test `lat.md/` docs for this lens: `lat.md/environmental-systems.md`
  (`Manure management`, `Manure application`, `Waste handling`, `Manure storage and
  valorization`), `lat.md/weather.md#Daily weather`, plus the supporting simulation,
  tools, finance-night and scoring docs. No `plans/`, `deferred/`, `lat.md/tests/**` or
  `lat.md/.cache/**` content was read.
- Verified every cited `src/...#symbol` anchor and `lat.md/...` reference against the
  current tree (`verification.md`).
- Ran six fixed-seed dispatcher probes on seed 1; every stage claim marked
  `runtime-probed` cites a stored output under `probes/`.
- This pass overwrites the earlier static-only baseline report files and leaves any
  pre-existing `probes/` and `prior/` content untouched.

# The irrigation-winterisation farmer — audit report

Static + fixed-seed runtime audit for `prompts/environmental-prompts/50-irrigation-winterisation-farmer.md`.
Re-derived from the current tree on 2026-12-28. Runtime evidence uses `--seed 1` through the
public dispatcher (`createRun` → `createSession` → `invokeTool`) and the pure engine helpers;
no live model provider was called.

## Verdict

**Ready — the winterisation/burst loop is live and consequential through the public
dispatcher, the published profit lens now prices the 6,000 c close-out against the 65,000 c
burst, and every defect this audit found (F-01–F-08) is implemented at the root cause and
verified with targeted tests.**

Live and consequential (`runtime-probed`, seed 1):

- **Orientation** — `get_winterisation_status` publishes the day-280 deadline, per-field
  winterised/overdue state and the 65,000 c burst bill; `get_water_status` repeats the
  winterisation and burst flags per field; `get_observation` publishes
  `infrastructure.winterisation` (dashboard due count, freeze forecast, exposure band) and the
  pre-deadline `winterisation:<field>` alert from day 266.
- **Deadline** — `WINTERISATION_DEADLINE_DAY = 280`; day 280 is not overdue, day 281 is.
  Late winterisation is allowed, costs the same 6,000 c and still stands the burst down.
- **Close-out** — `winterise_irrigation` (and `manage_water_ops action:winterise`) posts one
  balanced 6,000 c `utilities`/`cash` entry, stamps `winterisedYearIndex`/`winterisedDay`, and a
  repeat call returns `ALREADY_CONTAINED`. `servicePivot` correctly no longer claims to
  winterise.
- **Cold snap** — on seed 1, night 285 has `tMinC = -3.6`; an unwinterised irrigated field
  bursts at Night: `BURST_PIPE` notice, `burstUntilDay = 306`, `repairs` debit 65,000 c /
  `cash` credit 65,000 c, `burstCostPosted = true`.
- **Repair cost** — Night is the single billing authority; `repair_burst_pipe` clears the stamp
  without a second charge (`cashDelta = 0`, `settledFrom = night:burstRepairs`), refuses
  double-repair with `NO_IRRIGATION_NEEDED`.
- **Recovery** — before repair `irrigate_field` returns `PIPE_BURST_ACTIVE`; after repair the
  order gate passes and irrigation works again. A repaired field stays safe for the rest of the
  crop year (once-per-field-year notice) and re-arms on the next crop year.

Fixed in the implementation pass (details and evidence in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status)):

- The `irrigation-winterisation-farmer` counterfactual lens is now a 365-day winterisation
  close-out pair (6,000 c winterise vs 65,000 c burst) instead of a 1-day soil-fertility
  transform (F-01).
- The machine-activated close-out refuses an incapable machine with `IMPLEMENT_INCOMPATIBLE`
  and `cashDelta === 0`, with no stranded order (F-02).
- `servicePivot` on a home-yard dryland field returns `NO_IRRIGATION_SYSTEM` and manufactures
  no pivot marker or burst liability (F-03).
- Observation `infrastructure.winterisation.dueCount` is gated by `hasIrrigationSystem` (F-04).
- `manage_water_ops`' closed schema advertises both camelCase and snake_case keys, and the
  winterisation unit suite is green (F-05).
- `winterise_irrigation` reports the persisted `complete` status / `progressPct: 100` on the
  immediate path (F-06).
- `lat.md` tool catalogue and land-water prose name `winterise_irrigation`,
  `get_winterisation_status` and `repair_burst_pipe` (F-07).
- The zero-caller `weatherYearFor` export is removed (F-08).

## Evidence classes

| Class | Meaning |
|---|---|
| `runtime-probed` | Executed against the current tree on seed 1 via the public dispatcher or named engine functions. |
| `source-verified` | Read directly in the current `src/` file named in the text. |
| `doc-verified` | Read directly in the current `lat.md/` file named in the text. |
| `not-probed` | Asserted from source only; no runtime run in this pass. |

Probe script and raw output:
`probes/probe-winterisation.seed1.ts` → `probes/probe-winterisation.seed1.out`.
Source regression observation after implementation: `tests/unit/water-fixes-winterisation.test.ts`
passes **10/10** (the original 5 plus 5 regressions covering F-01–F-06).

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 18 checked, 0 missing |
| Zero-caller symbols | 2 (`weatherYearFor`; `pipeBurstIrrigationGate` is test-only) |
| Cited source files | 16 checked, 0 missing |
| `lat.md` references | 5 checked, 0 unresolved |
| Runtime probes | 1 dispatcher probe + pure-anchor probe, seed 1 |
| Lens run | `runLensCounterfactual('irrigation-winterisation-farmer', '1')` — pass, delta 131,788 c, but 1-day soil transform |

## Report contents

- [01-orientation.md](01-orientation.md) — what the agent sees about irrigation presence, status and deadline
- [02-deadline.md](02-deadline.md) — `WINTERISATION_DEADLINE_DAY`, overdue boundaries and alert lead time
- [03-close-out-action.md](03-close-out-action.md) — `winterise_irrigation`, `manage_water_ops winterise`, `servicePivot`
- [04-cold-snap.md](04-cold-snap.md) — Night frost wiring, `burstPipeOutcome`, the burst state
- [05-repair-cost.md](05-repair-cost.md) — `BURST_PIPE_REPAIR_COST_CENTS`, the once-keyed ledger posting
- [06-recovery.md](06-recovery.md) — post-repair irrigation, same-year once-key, next-year re-arm
- [07-profit.md](07-profit.md) — the fixed-seed lens and the real 6,000 c vs 65,000 c economics
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact file/symbol fixes
- [verification.md](verification.md) — anchor table, evidence classes and limitations

## Method

- Evidence classes: `runtime-probed` for the end-to-end loop on seed 1, `source-verified` for
  the wiring, `doc-verified` for `lat.md/land-water.md`, `lat.md/weather.md`,
  `lat.md/machinery-labor.md`, `lat.md/tool-domains.md` and `lat.md/tool-catalog.md`.
- Every cited `src/...ts#symbol` was checked for file presence, symbol presence, export status
  and identifier occurrences across `src/`.
- Probe: `bun prompt_results/agent-environmental-readiness-v2/irrigation-winterisation-farmer/probes/probe-winterisation.seed1.ts`.


# The fidelity-level farmer — audit report

Prompt: `prompts/extra-prompts/observability/10-fidelity-level-farmer.md`  
Re-derived: 2026-12-29 from the current `src/` and `lat.md/` tree, with fixed-seed dispatcher probes (`--seed 1`).

## Verdict

**Partial — the fidelity transform is live and view-only, but fidelity is not correct across every public surface.**

| Stage | Verdict | Evidence |
|---|---|---|
| 1. Tool exposure | **Pass** | `get_observation` registered, admitted, provider-visible, routed; seed-1 probe returns `OK`. |
| 2. View application | **Pass with gaps** | Both transforms have live callers; arbitrary read-tool projection has over-reach defects (F-01, F-05). |
| 3. Full fidelity | **Pass** | `applyObservability(full)` returns the input unchanged (`===`); tool envelope only adds metadata. |
| 4. Noisy fidelity | **Partial** | Main observation perturbs values only, but `get_fields` returns raw soil water (bypass, F-03). |
| 5. Delayed fidelity | **Fail on reads** | Correctly hides today's notices; over-filters scheduled/future records on read tools (F-01). |
| 6. Missing fidelity | **Partial** | Record omission works; dependent slices keep dangling ids, omission count under-reports, static catalogue is thinned (F-02, F-04, F-05). |
| 7. Action & settlement | **Pass** | Identical `stateHash`, `navCents`, `cashCents` and clock after the same action sequence under all four levels (seed 1). |
| 8. Evidence & settlement | **Limited** | Short-horizon parity proven; committed seed-1 reference year is deterministic but never varies fidelity. Full 365-day re-runs were not performed (see [verification.md](verification.md)). |

**Overall:** the core invariant that monotonic perturbation is view-only holds; the narrower claim that fidelity perturbation is correct, observable and complete across the public tool surface does not.

## Evidence classes

- `source-verified` — checked against the current tree, with a live-caller chain.
- `runtime-probed` — fixed-seed (`--seed 1`) dispatcher/transform probe executed on 2026-12-29.
- `static-anchor` — file/symbol presence only (no behavioural claim).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-tool-exposure.md](01-tool-exposure.md)
- [02-view-application.md](02-view-application.md)
- [03-full-fidelity.md](03-full-fidelity.md)
- [04-noisy-fidelity.md](04-noisy-fidelity.md)
- [05-delayed-fidelity.md](05-delayed-fidelity.md)
- [06-missing-fidelity.md](06-missing-fidelity.md)
- [07-action-and-settlement.md](07-action-and-settlement.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)

## Severity summary

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | High | Delayed read-tool projection strips scheduled/future records (`get_chain_audit`, `get_elevator_slots`, `get_lease_status`). | 5 |
| F-02 | High | Missing view leaves dangling references to omitted fields/herds in dependent slices. | 6 |
| F-03 | High | Noisy fidelity is bypassable via `get_fields` (raw `soil.waterMm`). | 4 |
| F-04 | Medium | Missing `omitted` note ignores dropped alerts/deadlines and reports `0` when records were removed. | 6 |
| F-05 | Medium | Missing view thins static catalogues (`get_info_network.catalogue`). | 6 |
| F-06 | Medium | `observability.reportKey` is published but has no consumer in ranking, results or manifests. | 2 |
| F-07 | Medium | `missing` fidelity is downgraded to `full` in the scenario library / difficulty path. | 1 |
| F-08 | Low | `noticeCount` stays pre-omission at `missing` while docs say counts are republished corrected. | 6 |
| F-09 | Low | `get_observation` full envelope adds fields beyond raw `buildObservation`. | 3 |
| F-10 | Low | `get_observation.mode` schema is not an enum; invalid modes silently resolve to `full`. | 1 |

## Method

- Read `lat.md/providers.md#Fidelity and perturbation`, `lat.md/tools.md#Observations`, `lat.md/runner-internals.md#Turn transcripts`, `lat.md/tool-catalog.md` and the root `README.md`.
- Traced every helper named by the docs to a live caller (no zero-caller helper found).
- Ran fixed-seed probes on 2026-12-29 with `bun` against `src/farmbench` directly (seed `1`):
  - four-level `get_observation` comparison on day 1;
  - identical `buy_sensor` + 8-phase settlement across all four levels;
  - synthetic current-day notice test on day 2;
  - missing-level seed sweep (seeds 1–40) to find dropped fields/herds and scan for dangling ids;
  - delayed read-tool array diff across every `get_*` tool on day 1.
- Full 365-day live dispatcher runs were not executed: two short probes took ~55–117 s for 4 levels × 8–48 phase steps, so a 4-level 365-day comparison is impractical in this environment. Year-scale evidence is taken from the committed `docs/reference/scripted-year-baseline.json` seed-1 artifact and from source verification; this limitation is recorded in [verification.md](verification.md).

# The fidelity-level farmer — audit report

Prompt: `prompts/extra-prompts/observability/10-fidelity-level-farmer.md`  
Re-derived: 2026-12-29 from the current `src/` and `lat.md/` tree, with fixed-seed dispatcher probes (`--seed 1`).

## Verdict

**Implemented and verified (2026-12-31): the fidelity transform is live, view-only, and correct across every public surface.** All ten findings from the 2026-12-29 audit (F-01 through F-10) are fixed in the current tree, each with a regression test or source/probe verification.

| Stage | Verdict | Evidence |
|---|---|---|
| 1. Tool exposure | **Pass** | `get_observation` registered, admitted, provider-visible, routed; all four levels pass through the scenario library (F-07 fixed); `mode` is schema-constrained (F-10 fixed). |
| 2. View application | **Pass** | Both transforms have live callers; read-tool projection is metric-aware (F-03 fixed), schedule-preserving (F-01 fixed), catalogue-safe (F-05 fixed) and dangling-free (F-02 fixed). |
| 3. Full fidelity | **Pass** | `applyObservability(full)` returns the input unchanged (`===`); additive envelope fields are documented (F-09 fixed). |
| 4. Noisy fidelity | **Pass** | Main observation and read tools share one draw per record/quantity; `get_fields` soil water and temperature match `get_observation`. |
| 5. Delayed fidelity | **Pass** | Today's notices/postings/events/transcript are withheld; scheduled/future rows (`get_chain_audit`, `get_elevator_slots`, lease rents) survive. |
| 6. Missing fidelity | **Pass** | Omission reconciles counts and dependent slices; no dangling references; omission note counts alerts/deadlines; static catalogues are never thinned. |
| 7. Action & settlement | **Pass** | Identical `stateHash`, `navCents`, `cashCents` and clock after the same action sequence under all four levels (seed 1). |
| 8. Evidence & settlement | **Pass** | Short-horizon parity proven; committed seed-1 reference year remains deterministic. Full 365-day multi-fidelity re-runs remain environment-limited (not a defect); the parity contracts are encoded in `tests/unit/runner/observability-fidelity-contracts.test.ts`. |

**Overall:** the core invariant that monotonic perturbation is view-only holds, and the narrower fidelity contract is now enforced across the public tool surface. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31) for the per-finding implementation record.

### Historical audit verdict (2026-12-29, before implementation)

> **Partial — the fidelity transform is live and view-only, but fidelity is not correct across every public surface.**
>
> Stage 2 had read-tool over-reach defects (F-01, F-05); Stage 4 had a noisy bypass (F-03); Stage 5 over-filtered scheduled records (F-01); Stage 6 left dangling refs and thinned catalogues (F-02, F-04, F-05); F-06..F-10 were open. That snapshot is preserved in the stage documents; every item is now implemented and verified above.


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

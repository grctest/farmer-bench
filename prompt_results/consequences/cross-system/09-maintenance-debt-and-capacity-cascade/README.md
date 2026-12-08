# 09 — Maintenance debt and capacity cascade

## Scope

Audits the chain from deferred service or skipped repair → degraded machine →
queue stall → shared crew/machine capacity loss → replacement decision → debt
carried into the next season. Coupling into crop, finance and weather systems is
traced only where machinery/capacity state crosses into them.

## Run identity

| Setting | Value |
|---|---|
| Seed | 1 (repeat 2, 3 specified) |
| Ruleset | standard |
| Opening scenario | default |
| Observability / detail | full / herd |
| Perturbation | baseline |
| Difficulty | standard |
| Stance | pragmatist |
| Horizon | 365 days (730 for debt, replacement lead time and year-boundary claims) |

Runtime was **not re-probed**: no minimal fixed-seed public-dispatcher probe was
authorized for this run. All claims are source-derived.

## Evidence classes

- **source-verified** — read directly in current source under `src/farmbench/`.
- **committed-artifact** — read in `lat.md/`, README or CHANGELOG.
- **runtime-probed** — none in this run.
- **historical** — prior `prompt_results/` audits; not used as current truth.

## Overall verdict

**Partially functional.**

Verdict: `Partially functional -> Partially functional (unchanged)`.

### Enhancement pass

Re-derived against current source (no runtime re-probe). Counts:
**5 confirmed / 1 corrected / 0 invalidated / 1 new** (F1, F2, F3, F5, F6
confirmed; F4 corrected; NEW-01 added). The overall verdict is unchanged: the
same two recovery seams (unbounded service restore, unwired repair idempotency)
and the same capacity-resume friction remain, and the Night service path can
additionally clear an active out-of-service state (NEW-01).

- **Technical support: partially functional.** Wear, breakdown gating, grounding,
  capacity derivation, repair-as-time, lien guards and one-shot ledger keys exist
  and are wired through real callers. Two recovery seams are incomplete: routine
  maintenance performs an uncapped full condition restore, and repair completion
  is not idempotent at the engine seam.
- **Economic: partially functional.** The repair quote/value/NAV chain is
  state-derived and balanced, but scheduled maintenance is far cheaper per
  condition point than repair and can lift a grounded machine straight back to
  100, which distorts the repair-vs-replace decision.

## Coverage caveats

- Source read only; no harness run, tests, lint, typecheck or `lat check`.
- Catalog `equipmentId` rows were not exhaustively enumerated; instance
  `machineId` values are state-derived at runtime and are shown as symbolic ids.
- Scheduler, shop, finance and machinery anchors were traced; peripheral
  enterprise call sites were sampled through grep rather than exhaustively.
- No prior audit output existed for this prompt directory at run time
  (`prompt_results/consequences/cross-system/` was absent).

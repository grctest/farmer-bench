# Consequence audit — recovery, remediation and residual damage

Audit of paid, bounded recovery and the residual damage it leaves behind, re-derived source-first on 2026-12-28 from the current `src/`, catalog and `lat.md/` truth for `prompts/consequences/cross-system/11-recovery-remediation-and-residual-damage.md`.

## Scope and method

- Read all current non-test Markdown directly under `lat.md/` (including `tool-catalog.md`, `tool-plumbing.md`, `tools.md`) plus root `README.md` and `CHANGELOG.md`; `plans/`, `deferred/` and old prompt prose were not used as current truth.
- Traced the current treatment, sprayer-hygiene, repair, drying, replant/resume, cull/removal, disposal and settlement engines first, then the public tool handlers, registry predicates, dispatcher validation, observation/alerts, ledger and scoring consumers.
- Replaced the prior report set in this directory. The previous pass was static anchor verification only and recorded no findings; no `prior/` or `probes/` directories exist here.

## Run identity

| Dimension | Value |
|---|---|
| Seed | `1` (repeat seeds `2`, `3` for coverage claims) |
| Ruleset | `standard` (`realism_v1` where its extra seams matter) |
| Observability / livestock detail | `full` / `herd` |
| Opening scenario / perturbation / difficulty / stance | `baseline` / `baseline` / `standard` / `pragmatist` |
| Horizon | `365` days; `730` days for residual grade, re-sale and year-boundary claims |
| Runtime probe | **Not re-probed** — no minimal fixed-seed public-dispatcher probe was authorized in this pass |

## Evidence classes

| Class | Use in this report |
|---|---|
| `source-verified` | All material implementation claims (file, symbol, caller chain, persisted fields, ledger/NAV reads) |
| `committed-artifact` | Repository files, `lat.md/` claims, `CHANGELOG.md` entries used only as documentation evidence |
| `historical` | Prior `prompt_results/` audits and earlier UX reports, used only as leads |
| `runtime-probed` | **None.** No dispatcher, test, lint, typecheck, `lat check`, full check or provider was run |

## Verdict

**Overall: Partially functional** (source-verified only).

- **Technical support: partially functional.** Eight of the ten consequence gates have a live, reachable, stateful and bounded implementation: treatment/withdrawal, sprayer cleanout/rinsate, machine/structure repair, grain drying/regrade, replant/resume, cull/removal, disposal, and the residue NAV bucket. The remaining gaps are that the documented uniform spray-residue refusal gate (`sprayResidueRefusal`) has **no live caller** in any outlet, so field-level contamination never refuses or discounts a sale; and the `manage_livestock action:treat` recovery course posts **no direct medicine/vet cost**, leaving only withdrawal opportunity cost and the per-phase chore-cap overtime.
- **Economic result: not verifiable.** No fixed-seed dispatcher probe was run, so post-recovery NAV, cash, re-sale price and settlement figures are asserted from source equations only, not observed. Numbers quoted are catalogue/rule constants and deterministic formulas, not executed run values.

## Coverage caveats

- Every chain below is source-derived; no runtime state or hash was captured. Signals such as "does not double-post" are proven by the presence and guard order of once-keys and invariant assertions in source, not by an executed replay.
- Seed 2/3, the 730-day horizon and `realism_v1` seams were audited by reading the same deterministic code paths; they were not executed.
- `src/farmbench/engine/observe-alerts.ts`, `observe-views.ts` and `observe.ts` are large; only the recovery-relevant projections and alert factories were traced end to end.
- Advisory-only calculators are explicitly separated from live posting/settlement paths in [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

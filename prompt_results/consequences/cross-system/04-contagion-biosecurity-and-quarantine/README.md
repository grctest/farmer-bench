# Consequence audit — contagion, biosecurity and quarantine

Static, source-first audit for `prompts/consequences/cross-system/04-contagion-biosecurity-and-quarantine.md`. Re-derived from the current `src/` and `lat.md/` tree on 2026-12-28.

## 1. Scope and run identity

| Item | Recorded value |
|---|---|
| Prompt | `prompts/consequences/cross-system/04-contagion-biosecurity-and-quarantine.md` |
| Ruleset | current tree (no `plans/`, `deferred/` or old prompt text used) |
| Seed | `1` (repeat seeds `2`, `3` prescribed; not executed) |
| Difficulty | `standard` |
| Observability / detail | observability `full`, livestock detail `herd` |
| Perturbation | `baseline` |
| Stance | `pragmatist` |
| Horizon | 365 days (730-day and `individual`/`cohort` detail prescribed; not executed) |
| Runtime probe | **not performed** — no fixed-seed public-dispatcher probe was authorized |
| Evidence classes | `source-verified` for every claim below; no `runtime-probed` claims |

The engine exposes the same deterministic simulation through `src/farmbench/runner/dispatcher.ts#invokeTool`. Prior `prompt_results/` files for this path were placeholder static-anchor checks and are treated as historical only.

## 2. Overall verdict

**Partially functional** (source-verified; not runtime-probed).

- **Technical support — partial.** The authoritative sale gate, withdrawal clocks, lot food-safety block, apiary hold, processor capacity ledger, depot settlement keys and observation projections exist and are wired. Several coupling gaps remain: an unscreened `rehome_livestock` outlet, a material-vector episode with no ending/clearance, an event outbreak that never becomes persisted disease, and an oldest-death masking bug in the dead-stock clock.
- **Economic result — not re-probed.** Source-verified costs exist for treatment, vet scripts, diagnostics, disposal, depopulation, residue lab fees/fines, evasion fines and waste duties; no live NAV, replay or 730-day run was executed in this pass.

## 3. Evidence classes used

- **source-verified** — read from the named current file/symbol and its callers in `src/`.
- **committed-artifact** — catalog/code artifact present in the tree (used only where explicitly named).
- **runtime-probed** — none; no public-dispatcher probe was authorized.
- **historical** — prior `prompt_results/` content, used only as a pointer.

A disease label, notice or advisory projection without a persisted gate and settlement effect is not treated as an implemented consequence.

## 4. Gate verdicts

| Gate | Verdict |
|---|---|
| 1. Triggerable and reachable | Partial — natural disease, material vector and reportable standstill are reachable; no sick-animal purchase path and event outbreak is not persisted |
| 2. Immediate and stateful | Pass — disease, quarantine, treatment, lot hold and residue result are persisted |
| 3. Progressive and bounded | Partial — prevalence/mortality/withdrawal bounded; material-vector episode has no bounded end |
| 4. Propagating | Partial — pen SEIR stays inside a pen; neighbour spread is risk uplift only; event outbreak not propagated |
| 5. Persistent | Partial — disease/quarantine/withdrawal/lot holds survive rollover; episode start/end incomplete |
| 6. Observable and actionable | Partial — alerts and decision projection name ids and tools; deadlines weak and event outbreak has no gate alert |
| 7. Recoverable at real cost | Partial — treatment/vet/diagnostic/disposal/depopulation priced; material-vector clearance missing |
| 8. Valued and refused correctly | Partial — one sale gate and one food-safety block across most outlets; `rehome_livestock` bypass and alternate-outlet withdrawal gap |
| 9. Settled and durable | Partial — once-keyed fines/duties/slots; dead-stock clock masks older deaths |
| 10. Repeatable and economical | Not verifiable — deterministic source structure but no 365/730-day runtime probe authorized |

## 5. Highest-severity findings

1. **High** — `rehome_livestock` removes animals with no biosecurity gate (`src/farmbench/tools/registry/animal-care.ts:1782`).
2. **High** — material-vector episode never ends or clears, permanently blocking sale (`src/farmbench/engine/livestock-movements.ts:607`, `:704`).
3. **High** — `livestock_disease` event applies health/mortality without a persisted disease or quarantine (`src/farmbench/engine/livestock-tick-helpers.ts:82`).
4. **High** — dead-stock clock selects the newest outstanding death with `Math.max`, masking stale deaths (`src/farmbench/engine/livestock-husbandry.ts:1520`, `:1604`).
5. **Medium** — `HealthEpisodeState` start/end is written only for material-vector episodes; no herd-disease start stamp.
6. **Medium** — alternate consumption outlets do not resolve source-herd withdrawal/residue from state; `lotConsumptionBlock` only tests residues when a seed is supplied and defaults `withdrawalActive` false.

Full evidence, exact fixes and paired regressions are in [findings-and-fixes.md](findings-and-fixes.md).

## 6. Coverage caveats

- No runtime probe, test, lint, typecheck, `lat check`, full check or provider was run (respecting the prompt's no-re-probe rule).
- Repeat seeds `2`/`3`, `individual`/`cohort` detail and 730-day carryover were not executed; conclusions about determinism and year-boundary persistence are source-derived.
- `lat.md` documentation was cross-checked against source; one mismatch is recorded (`poultryHpaiDrawEnabled: true` vs the doc's "no natural poultry HPAI draw under `standard`").
- No source, test, catalog, config, `lat.md/` or other prompt folder was modified.

## 7. Report contents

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


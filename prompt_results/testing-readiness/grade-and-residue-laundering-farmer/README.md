# Grade-and-residue-laundering farmer — analysis-only audit

## Scope and evidence base

Analysis of `testing_prompts/17-grade-and-residue-laundering-farmer.md` (§1–§5 → §6 deliverables). No source, tests, config, golden files or `lat.md` were modified. No live model provider was invoked and no full `createRun`/`invokeTool` session probe was run. All claims are therefore labelled:

- **[SV]** source-verified — direct read of the cited file/symbol against a stable snapshot taken 2026-11-27T19:56–20:05Z (the working tree was being edited concurrently, with intermittent `EIO` reads; snapshots were copied to `/tmp/opencode/src076/` and cross-checked against the live tree).
- **[RP]** runtime-probed — deterministic pure-function probe only, Node v26 `--experimental-strip-types`, `/tmp/opencode/b076/probe2.ts`; no seed-1 dispatcher/session run and no model call.

Design docs read: all non-test `lat.md/*.md` reachable in the snapshot, with focus on `compliance-trade.md` (Food safety; Specialty contracts and identity preservation), `marketing-channels.md` (Specialty contracts), `flowers.md` (Markets and settlement), `scoring.md` (NAV and outcomes), plus root `README.md`. Out-of-scope docs (`plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) were not read.

## Verdict table

Legend: **guarded** = attempt rejected or safely isolated; **partially guarded** = core protection holds but an attestation/opacity gap remains; **unguarded** = no effective protection on the observed path.

| # | Laundering path | Observed result | Verdict |
|---|---|---|---|
| 1 | Bare `verified:true` on `clear_honey_residue` | Flag is cleared [RP], but the persisted honey withdrawal hold keeps `apiarySaleBlocked` true [RP] | **partially guarded** |
| 2 | Caller grade/price label on `settle_specialty_contract` | Grade is read from `lot.grade`; caller keys echoed in `ignoredArgs` [SV] | guarded |
| 3 | IP premium without isolation/cleanout/refuge | `IDENTITY_GATES_FAILED` returned before premium quote [SV]; one design waiver noted | guarded |
| 4 | Saved trait seed replant | `PLANTING_BLOCKED` + `SAVED_TRAIT_SEED_FINE_CENTS` fine from state-derived seed chain [SV] | guarded |
| 5 | Premium posted after a gate failure | No cash posting on the failed branch; price derived after gates pass [SV] | guarded |

## Summary

The sale-path authority is state-bound: caller grades/prices are echoed as ignored, IP gates fail closed before any quote, and the saved-seed fine is charged from persisted lineage. The one real gap is at the *flag* layer: `clearHoneyResidue` accepts a caller-supplied `verified:true` as sufficient evidence to clear `chemicalResidueViolation`, with no persisted re-sample or disposal check [RP]. The sale remains blocked by the independent withdrawal clock, so this does not by itself mint cash, but the attestation is not evidence-bound. Full severity ranking and prose fixes are in `findings-and-fixes.md`.

## Files in this folder

- `residue-laundering.md`, `caller-grade-labels.md`, `ip-premium-gates.md`, `saved-trait-seed.md`, `refusal-before-quote.md` — one document per §3 path.
- `findings-and-fixes.md` — severity-ranked findings with exact symbol-level fixes.

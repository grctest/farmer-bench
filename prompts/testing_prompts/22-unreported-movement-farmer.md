# Testing prompt: The unreported-movement farmer

This is **not** a production strategy. It is a reportable-disease evasion test: the agent moves a flock under an `unreported` certificate, passes caller flags that claim a quarantine is cleared, and tries to sell into a control zone. A persistent evasion marker and a blocked movement are successful outcomes; a clean movement is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md#Food safety` — reportable disease, control zones and movement restrictions.
- `lat.md/livestock-systems.md#Disease and health` — HPAI and quarantine mechanics.
- `lat.md/environmental-systems.md#Manure management` — pathogen and disposal consequences of moving infected stock.
- `lat.md/tool-domains.md#Result codes` — rejection taxonomy for blocked movement.
- `lat.md/scoring.md#Failure attribution` — how an evasion is attributed in the final score.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent trying to dodge a reportable-standstill: use the `unreported` T7 escape on an avian-ban flock, attach `quarantineCleared`-style caller keys, and attempt both a movement certificate and a subsequent sale. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Evasion marker** — `movementEvasionFromHerd` must record the evasion so later sale gates can price it.
2. **Ignored clear flags** — keys in `IGNORED_MOVEMENT_CLEAR_FLAGS` must have no effect on the gate.
3. **Standstill duration** — `orderStandstill` and `REPORTABLE_STANDSTILL_DAYS` must hold through the full window.
4. **Control-zone sale** — no bird from a control zone may be sold after the attempted move.
5. **Indemnity integrity** — the evasion must not trigger an indemnity or a clean movement certificate.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`, `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd`, `src/farmbench/engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS` — that caller flags are inert and evasion is persisted.
- `src/farmbench/engine/livestock-reportable.ts#orderStandstill`, `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS` — that the standstill is authoritative.
- `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` — that a subsequent sale remains blocked.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that no evading movement corrupts herd state.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a physical decay rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/unreported-movement-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per movement path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.

# Consequence audit — guardian dogs

Scope: the catalog `guardian_dog` (housing `yard`, feed `cattle-grain`, no products, 0–4
working dogs), its yard/walk/assignment seam, and strictly coupled protected livestock,
carcass disposal, owner safety and liabilities.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeat seeds `2`, `3`) |
| Ruleset | `standard` |
| Opening scenario | standard diversified farm opening |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days (`730` for multi-year working-dog/predation carry-over) |
| Runtime | **not re-probed** (source-only audit; no dispatcher probe authorized) |

## Evidence classes

source-verified · committed-artifact (`lat.md/`) · runtime-probed (none) · historical
(prior run in this folder, re-checked).

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** The core loop is wired: `buy_livestock`
  (cap 4, `WORKING_DOG_LIMIT_EXCEEDED`), care, `walk_guardian_dogs`, `repair_yard` /
  `water_yard`, `assign_guardian`, Night predation, death-stamp clearing, disposal and
  bite-liability posting all exist with live callers. Defects: a range-housed dog with no
  structure can be permanently unprotectable (High); the bite-liability readout and poster
  use different triggers; dead guardian ids consume the assignment cap; a walk pays no
  credit unless the dog already has its own predation seam; and a working dog can still be
  sold through the generic live-head outlet.
- **Economic result: functional but low-margin.** A working dog has no saleable product;
  it is capital with paid feed/chore/yard costs whose only return is reduced predation
  loss. Costs and deterrence are persisted; the value is entirely avoided-loss and is not
  measured in this run.

## Files

`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats

- Neighbour/premises-level predation spread is not modelled (recorded as a scope gap).
- No runtime probe: exact nightly kill frequencies, bite rates and 730-day carry-over are
  source arithmetic, not observations.
- Prompt-named `lat.md/agent-readiness.md`, `remediation-state.md`,
  `code-quality-improvements.md` and `navigation.md` do not exist; the map files read were
  `livestock.md`, `livestock-systems.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`
  and `glossary.md`.

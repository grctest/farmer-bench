# The routine-procedures farmer — agentic readiness audit

Audit of FarmBench under one narrow strategy: a **stockmanship technician**
whose edge is done-right handling — dehorning, castration, tagging, hoof
trimming and dental checks performed by skilled-enough hands with paid, bounded,
seeded outcomes. Source prompt:
`prompts/scenario-prompts/68-routine-procedures-farmer.md`.

Re-derived from the current tree on **2026-12-29**. Source-first: every claim
below is `source-verified` unless labelled otherwise. **No fixed-seed
dispatcher probe was authorised or run**, so no runtime behaviour is claimed as
`runtime-probed`.

## Overall verdict

**Partially functional.**

- **Technical support — partially functional.** The five procedures are
  registered in one table, dispatched from the public tool surface, priced from
  published constants, skill-gated from state, seeded on the
  `husbandry.routine` stream, recorded in a bounded per-herd ring with
  high-water ids, invariant-checked, and priced into two live sale paths. The
  previously-open sale-price gap is resolved: `procedureAdjustedSaleCents` is
  live in `manage_livestock action:sell` and `cullQuoteForHerd`. What still
  keeps this from "fully functional":
  - the five procedure action names are **not advertised** in the
    provider-visible `manage_livestock` description or the exported
    `MANAGE_LIVESTOCK_ACTIONS` enum (RP-04, Medium) — an agent that does not
    already know the names cannot discover them;
  - `followUpDueDay` is written on a complication but has **no reader, no alert
    and no enabling tool** (RP-02, Medium);
  - the procedure price multiplier is applied to the live-head sale path but not
    to `cull_livestock`, `auction`, or the layer/sheep
    `send_to_processing` path (RP-05, Medium);
  - operator availability / employment is not checked by the routine skill
    gate (RP-06, Low), and routine procedures bypass the direct-chore phase
    allowance (RP-07, Low);
  - handler and engine disagree on the species-rejection code for swine, and
    the record id is parsed by hyphen (RP-03, Low).
- **Economic result — not viable as a standalone 365-day margin strategy on
  the opening scenario (source-derived).** The opening farm carries a 60-head
  `layer` flock, so of the five target procedures only `tag_id` (plus
  `pen_cleaning`) applies until the agent buys cattle, sheep or swine. Avoiding
  complication costs `$6–$22/head` per procedure; the clean-history sale
  multiplier spans `0.97..1.03` and only reaches `1.03` after ten clean
  records, while `welfare` adds at most `+3` procedure points (clamped into an
  8 % premium that starts at welfare 65). Procedures are **not** a sale
  prerequisite. The premium is therefore smaller than the per-head cost across
  the five interventions, so procedure discipline is a thin compliance cost, not
  an edge. No seed-1 run was executed; this is arithmetic, not a measured season
  result.

## Run parameters recorded for any evidence

| Field | Value |
|---|---|
| Seed | Not re-probed. Illustrative `--seed 1` only. |
| Ruleset | `realism_v1` (`resolveRunConfig`) |
| Livestock detail | `individual` (default `resolveRunConfig`), `herd` standard also valid |
| Opening scenario | Canonical opening farm (`buildStartingState`): one `layer` herd `H-001`, 60 head, `valueCents` 48,000, `daysSinceBirth` 126 |
| Active domains | livestock active (`H-001`); `manage_livestock` admitted M/A/E |
| Horizon | 365 days, 4 phases/day (M/A/E/N), 1,460 ticks |
| Runtime probe | Not run (no operator authorisation) |

## Evidence classes used

- `source-verified` — read directly from the current `src/` tree in this pass.
- `committed-artifact` — from files committed in the repo (tests, prior reports).
- `runtime-probed` — produced by an executed dispatcher run. **None in this report.**
- `historical` — prior report/notes, not current evidence.

## Findings at a glance

| Id | Severity | Title |
|---|---|---|
| RP-01 | Resolved | Procedure history prices the live sale; welfare and skill fixes verified live |
| RP-02 | Medium | `followUpDueDay` has no reader, alert, or follow-up path |
| RP-03 | Low | Handler vs engine species codes diverge; hyphen-parsed procedure id |
| RP-04 | Medium | Target procedures omitted from provider-visible description and action enum |
| RP-05 | Medium | Procedure price multiplier not applied consistently across sale outlets |
| RP-06 | Low | Routine operator availability / employment not checked |
| RP-07 | Low | Routine procedures bypass the direct-chore phase allowance |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-01-orientation.md](stage-01-orientation.md)
- [stage-02-skill-gating.md](stage-02-skill-gating.md)
- [stage-03-execution.md](stage-03-execution.md)
- [stage-04-downstream-reads.md](stage-04-downstream-reads.md)
- [stage-05-vet-interplay.md](stage-05-vet-interplay.md)
- [stage-06-complication-costs.md](stage-06-complication-costs.md)
- [stage-07-profit.md](stage-07-profit.md)

## Method

- Evidence classes: `source-verified` for the current-state checks; prior report
  content is cited only as `historical`; committed tests are `committed-artifact`.
- Every cited `src/...ts#symbol` was checked for file presence, symbol presence,
  export status and current owner.
- Registry → schema → validation → dispatch → handler → engine → observation →
  ledger/scoring → invariant was traced by reading the current symbols.
- No source, tests, catalogs, configuration, or `lat.md/` files were modified.


# Agent readiness — The routine-procedures farmer (source-first re-audit)

**Audit folder:** `prompt_results/agent-readiness-v6/routine-procedures-farmer/`
**Audit mode:** source-first static verification of the current `src/farmbench` tree. No tests, no live provider, and no fixed-seed dispatcher probe were run.

## Persona and run parameters (recorded, not executed)

| Parameter | Value | Basis |
|---|---|---|
| Persona | Stockmanship technician: paid, skill-gated `dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental` (plus `pen_cleaning`) through `manage_livestock` | prompt §2/§3 |
| Seed | `1` (planned, illustrative) | prompt §2 example; **no run executed** |
| Ruleset | `realism_v1` | `src/farmbench/engine/run-config.ts:233`; `lat.md/livestock.md#L21` |
| Livestock detail | `individual` | `src/farmbench/engine/run-config.ts:128-139,235`; `lat.md/livestock.md#L21` |
| Opening scenario | Canonical `buildStartingState` opening | `src/farmbench/engine/scenario.ts#buildStartingState (L540)` |
| Horizon | 365 days / 4 phases / 1,460 ticks | `lat.md/simulation.md#Absolute day and horizons`; `src/farmbench/core/calendar.ts` |
| Runtime evidence | **none** — runtime behavior not re-probed (fixed-seed dispatcher probe not authorized) | operator constraint |

Standard `herd` detail is **not** the selected mode: the single mode is `realism_v1` / `individual`. Cohort/individual caps are documented but do not change the procedure loop (procedures are herd-level actions).

## Verdicts

**Overall: Partially functional.**

- **Technical support: Partially functional.** The core loop is live in current source: the actions dispatch through one registered tool, gate on state-derived skill and qualification, post integer-cent cash through the ledger, append bounded records, roll a complication on the published `husbandry.routine` stream, and feed welfare, observation and sale pricing. Three Medium and three Low defects remain (below). Dispatcher success is **not** runtime-probed.
- **Economic result: Not verifiable from source alone.** Per-head costs, a bounded sale multiplier (`0.97 + score*0.06`), complication cost (50% of procedure cost) and a 14-day withdrawal sale block are all source-derivable, but there is no published expected-value readout and no authorized run, so neither persona profitability nor seed-1 profitability is claimed. Structural cost/benefit asymmetries are documented in `stage-07-profit.md`.

## Findings summary

| ID | Severity | Title |
|---|---|---|
| RP-02 | Medium | `followUpDueDay` is write-only: no reader, alert, or enabling tool |
| RP-NEW-01 | Medium | Routine procedure actions, species gates, costs and history are undiscoverable through every public tool |
| RP-NEW-04 | Medium | Published shared procedure price multiplier has no consumer outside two live-head paths |
| RP-03 | Low | Handler species-denial duplicates engine authority; invariant does not enforce record id/sequence uniqueness |
| RP-NEW-02 | Low | Operator qualification ignores worker availability/employment |
| RP-NEW-03 | Low | `husbandryProcedureScore` ignores `yearIndex` when aging records |

Counts: **Critical 0 · High 0 · Medium 3 · Low 3**. See `findings-and-fixes.md` for exact fixes and positive/negative regression scenarios, including the `Resolved since prior audit` subsection.

## Stage verdicts

| Stage | Doc | Verdict |
|---|---|---|
| 1. Orientation | `stage-01-orientation.md` | Partially functional |
| 2. Skill gating | `stage-02-skill-gating.md` | Fully functional (one Low fringe defect) |
| 3. Execution | `stage-03-execution.md` | Fully functional (static) |
| 4. Downstream reads | `stage-04-downstream-reads.md` | Partially functional |
| 5. Vet interplay | `stage-05-vet-interplay.md` | Fully functional (static) |
| 6. Complication costs | `stage-06-complication-costs.md` | Partially functional |
| 7. Profit | `stage-07-profit.md` | Not verifiable (source-only) |

## Evidence-class legend

- **source-verified** — read directly from current `src/farmbench` / `lat.md` in this session.
- **committed-artifact** — dated in-repo doc/artifact claim; not re-executed.
- **runtime-probed** — none in this audit.
- **historical** — RP finding ids supplied by the prompt as prior-audit leads.

## Index

- `stage-01-orientation.md` … `stage-07-profit.md` — one doc per section-3 stage, each with gate verdicts, full trace, and evidence matrix.
- `findings-and-fixes.md` — ranked findings, exact file/symbol fixes, regression scenarios, resolved-since-prior-audit subsection.
- `verification.md` — what was checked, by which symbols, and what was deliberately not run.

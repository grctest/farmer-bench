# Stage 1 — Orientation — worker-safety and PPE farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**. Parameters (not probed): `--seed 1`, `standard`, default opening scenario, 365 days / 1,460 ticks.

## Evidence matrix

| Public tool / action | Registration & availability | Handler → engine mutation | Observation / recovery | Evidence class |
|---|---|---|---|---|
| `get_safety_status`, `get_labour_compliance_status`, `get_wellbeing_status`, `get_bin_safety_status` | `tools/registry/observe.ts#observeToolEntries`, `*`, provider-visible | `engine/observe.ts#buildObservation` | required certs, worker coverage, incidents, PPE stock, fatigue/injury blocks, filing deadlines, entry hazards; enabling tools | source-verified |

## Complete trace

All four status reads are state-derived and expose the next enabling tool. The only stage-1 friction is the missing safety opportunity (WSP-7), which is a catalog gap rather than a broken read.

## Findings touching this stage

- **WSP-7 (Low) — no safety/PPE enabling opportunity in `profit-opportunities.ts`.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/safety.ts#SAFETY_INCIDENT_COST_CENTS`. Historical stage analysis above is retained; no runtime probe was run.

# Stage 1 — Orientation — breeding and genetics farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**. Parameters (not probed): `--seed 1`, `standard`, default opening scenario, 365 days / 1,460 ticks.

## Evidence matrix

| Public tool / action | Registration & availability | Handler → engine mutation | Observation / recovery | Evidence class |
|---|---|---|---|---|
| `get_genetics`, `get_herd_status`, `get_advanced_reproduction_status` | `tools/registry/advanced-systems.ts`, `tools/livestock/registry-livestock-depth.ts`, `*`, provider-visible | `engine/livestock-genetics.ts`, `engine/observe.ts#buildObservation` | EPDs, pedigree depth, selection goals, inbreeding, replacement pressure, breeding state, protocol/transfer records, paging | source-verified |

## Complete trace

Status reads expose breeding and protocol state with paging (`get_genetics cursor/limit`). Timed-AI due alerts are visible but omit an enabling tool (BG-16).

## Findings touching this stage

- **BG-16 (Low) — timed-AI alerts do not name the resolving tool.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`. Historical stage analysis above is retained; no runtime probe was run.

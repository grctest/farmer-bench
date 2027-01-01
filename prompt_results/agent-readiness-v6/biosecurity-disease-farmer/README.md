# Prompt: The biosecurity and reportable-disease farmer

Agent-readiness v6 audit of `prompts/scenario-prompts/53-biosecurity-disease-farmer.md`,
re-derived from current `src/` and current `lat.md/` on 2026-12-29. No runtime
probe was run.

## Overall verdict

**Fully functional (source-verified; all v6 findings implemented and verified on
2026-12-30).**

The 2026-12-29 audit raised eight findings (BD-1..BD-8). All eight have since
been implemented at the root cause in `src/` and verified with the targeted
regressions in `tests/unit/agent-readiness-v6-biosecurity-disease-farmer.test.ts`,
so the containment loop is exposed, reachable, dispatched, effective and settled
in source. No live model or fixed-seed public-dispatcher probe was run: the
prompt permits one only with explicit operator authorization, which was not
granted in this pass, so no claim below is presented as `runtime-probed`.

| Axis | Result | Evidence class |
|---|---|---|
| Technical support | Fully functional: the containment loop is exposed, reachable, dispatched, effective and settled in source; BD-1..BD-8 implemented and verified by targeted regression tests | `source-verified` + targeted `bun test` |
| Economic result | Not re-probed. Source-derived arithmetic only: prevention costs are small per herd, but the default natural disease hazard is ~0.5–1% per year, so the prevention edge is thin; indemnity is 50% of removed book value, never a gain; a full 365-day fixed-seed run was not executed | `source-derived arithmetic` (not `runtime-probed`) |

No fixed-seed public-dispatcher probe was run: the prompt permits one only with
explicit operator authorization, which was not granted in this pass. Nothing
below is claimed as `runtime-probed`, and no source-only result is presented as
proof that a dispatcher path succeeds end-to-end.

### Implementation (2026-12-30)

| ID | Severity | Status |
|---|---|---|
| BD-1 | High | Implemented and verified |
| BD-2 | High | Implemented and verified |
| BD-3 | Medium | Implemented and verified |
| BD-4 | Medium | Implemented and verified |
| BD-5 | Medium | Implemented and verified |
| BD-6 | Low | Implemented and verified |
| BD-7 | Low | Implemented and verified |
| BD-8 | Low | Implemented and verified |

Per-finding files, symbols, regressions and verification commands are in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30)
and [verification.md](verification.md).

## Run model recorded for this audit

| Field | Value |
|---|---|
| Seed | `1` (recorded for the planned run; no dispatcher probe executed, so no draw was consumed) |
| Ruleset | `realism_v1` (`resolveRunConfig`, `src/farmbench/engine/run-config.ts:236`) with `livestock.detail: 'individual'` (`resolveLivestockDetail`, `run-config.ts:131`) |
| Opening scenario | canonical `standard` opening (`buildStartingState`, `src/farmbench/engine/scenario.ts`): one layer herd `H-001` (60 head, book value 48,000 c, `daysSinceBirth: 126`), cash 10,000,000 c, operating line 5,000,000 c, one management-zone field |
| Active domains | `livestock` is the opening domain (H-001 exists); predation, herd-health, movement and reportable paths all unlock on `state.livestock.length > 0` |
| Horizon | 365 days = year 0 day 1 → year 1 day 1; 1,460 phase ticks (M/A/E/N) |
| Persona goal | outbreak-free, saleable herd and a profit after containment costs |

## Evidence classes used

- `source-verified` — read from current `src/` and `lat.md/` on 2026-12-29.
- `committed-artifact` — not relied on for current status.
- `runtime-probed` — none in this pass.
- `historical` — prior audit reports were not used to establish current status.

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| BD-1 | High | `rehome_livestock` removes head and moves cash with no `livestockSaleGate` check (and ignores animal-id scope) |
| BD-2 | High | Any reportable pathogen except HPAI can be declared on a healthy herd, unlocking a 30-day standstill and 50% depopulation indemnity |
| BD-3 | Medium | ASF/PRRS/HPAI standstill radius is skipped for non-avian herds when premises distance cannot be resolved |
| BD-4 | Medium | Material-vector health episodes never clear, so one contaminated feed lot blocks every sale forever |
| BD-5 | Medium | The 25,000 c evasion fine posts on the allowed path but is not echoed by the successful sale responses |
| BD-6 | Low | `severity` passed to a non-HPAI reportable `report_disease` is dropped without an `ignoredArgs` disclosure |
| BD-7 | Low | `manage_predation` has no availability predicate and is advertised with no herds |
| BD-8 | Low | The `standstill` action name is a read-only alias of `standstill_status`, and the follow-up action aliases are absent from `MANAGE_LIVESTOCK_ACTIONS` |

Full detail, exact fixes and regressions are in
[findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md) — re-derivation method, anchors, evidence classes
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regressions
- [orientation.md](orientation.md) — stage 1: orientation and read consistency
- [prevention.md](prevention.md) — stage 2: vaccination, herd health and predation
- [arrival-control.md](arrival-control.md) — stage 3: purchases, standstill and movement certificates
- [outbreak.md](outbreak.md) — stage 4: disease advance, SEIR, reportables and standstills
- [standstill-and-sale-gates.md](standstill-and-sale-gates.md) — stage 5: gate parity across every outlet
- [depopulation.md](depopulation.md) — stage 6: depopulation, indemnity and disposal
- [profit.md](profit.md) — stage 7: cash, receivables, NAV and repeatability

## Method

- Worked source-first: all stage findings come from the current `src/` tree and
  the current `lat.md/` design docs, with `lat.md/` treated as the map rather
  than proof of runtime success.
- Recorded evidence class for every material claim.
- Did not run `bun test`, the full check chain, or a live model provider.
- Did not modify `src/`, tests, catalogs, config or `lat.md/`.
- Did not touch `prior/` or `probes/` (none exist in this folder).


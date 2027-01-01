# The herd-work-day farmer — agentic readiness audit

Audit of FarmBench for one narrow strategy: a **muster-day manager** whose edge
is handled herds — booking mustered hoof-trim, weigh and FEC-directed drench
sessions, reading real weights without inventing performance, and keeping the
vaccine fridge cold so treatments work. Target:
`prompts/scenario-prompts/54-herd-work-day-farmer.md`.

Re-derived from the current tree on **2026-12-29**. Source-first: every claim
below is `source-verified` unless labelled otherwise. **No fixed-seed
dispatcher probe was authorised or run**, so no runtime behaviour is claimed as
`runtime-probed`.

## Overall verdict

**Fully functional (remediated 2026-12-31).** All eleven findings in scope
(HWD-01, HWD-02, HWD-03, HWD-04, HWD-06, HWD-07, HWD-08, HWD-09, HWD-10,
HWD-11, HWD-12) are implemented and verified against the current source and
targeted tests. The technical support verdict is **fully functional**: the
public `manage_herd_work` surface reaches real handlers, the early-completion
guard is a registered domain rejection, completion reports the posted session
cost, the cold chain is recoverable through a priced `restock_vaccine` action,
the opening layer flock can be FEC-directed drenched with a real intake effect,
and observation/status expose the next enabling action.

- **Economic result — no longer source-derived as inert.** The opening layer
  flock can now be drenched with a licensed anthelmintic and a persisted FEC
  burden feeds the tick's intake factor; a targeted drench clears both the herd
  FEC and the standing paddock load. Session costs remain real (1,500–3,000 c
  plus overtime) and a standalone 365-day profitability claim was not
  re-probed — see the historical arithmetic below for the cost/return structure
  that still governs a run.

See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-post-remediation)
for the per-finding implementation table and
[verification.md](verification.md) for exact commands and results.

| Id | Severity | Status |
|---|---|---|
| HWD-01 | High | Implemented and verified |
| HWD-02 | Medium | Implemented and verified |
| HWD-03 | Medium | Implemented and verified |
| HWD-04 | Medium | Implemented and verified |
| HWD-06 | Low | Implemented and verified |
| HWD-07 | Low | Implemented and verified |
| HWD-08 | Low | Implemented and verified |
| HWD-09 | Low | Implemented and verified |
| HWD-10 | Low | Implemented and verified |
| HWD-11 | Low | Implemented and verified |
| HWD-12 | Low | Implemented and verified |

Resolved before this pass and re-verified: **HW-01**, **HW-02**, **HW-04**,
**HW-05**, **HWD-05**.

## Pre-remediation snapshot (2026-12-29 audit)

> The following text is the original source-only audit snapshot. Its
> "Partially functional" verdict and open-finding list are historical and were
> superseded by the implementation status above.

**Partially functional (historical pre-remediation).**

- **Technical support — partially functional.** `manage_herd_work` registers
  once (order 116.1), is provider-visible, is phase-gated `M/A/E`, is hidden
  until the livestock domain exists (the opening farm carries `H-001`, a 60-head
  `layer` flock, so it is reachable), and reaches real handlers
  (`scheduleHerdWorkDay`, `runWeighSession`, `runHoofTrimSession`,
  `runDrenchDecision`) with a shared completion gate, one-time completion,
  once-keyed ledger posting and an invariant-validated seam. Booking now creates
  a proposed `herd_work` work order with `activationPath: 'activate_work_order'`
  that `activateOperationWorkOrder` binds to an operator without a field
  machine (old HW-01 resolved), and a caller-supplied `skill` is echoed in
  `ignoredArgs` (old HW-02 resolved). Blocking defects remain:
  - the not-yet-due guard returns the **unregistered** result code
    `NOT_YET_DUE`; the dispatcher sees an unregistered code and converts an
    ordinary agent mistake into a `HARNESS_ERROR` with `harness: true`
    (HWD-01, High);
  - the completion payload reports `costCents` as **only the overtime charge**
    while the ledger posts the full 1,500–3,000-cent session cost (HWD-02);
  - the vaccine cold chain has **no recovery path**: `fridgeExcursions` only
    grows and `vaccineEfficacy = max(0, 1 - excursions*0.1)` is permanently
    eroded, so a multi-night outage locks efficacy at zero for the rest of the
    run (HWD-03);
  - the drench decision is **economically inert on the opening farm**: the
    opening flock is `layer` (no licensed anthelmintic), and
    `parasiteLoadForHerd` returns a zero load when the farm has no paddocks
    with a persisted `parasiteLoad`, so a costed drench buys at most a few
    health points that decay (HWD-04).
- **Economic result — not viable as a standalone 365-day strategy on the
  opening scenario (source-derived).** Every muster is a real cash cost
  (`hoof_trim` 3,000c/4 h, `weigh` 1,500c/2 h, `drench` 2,000c/3 h, plus
  overtime at 8 direct chores/herd/phase). `weigh` is valuation-neutral except
  for a ±3 % seeded reading of the species baseline that already prices the
  unweighed herd; `hoof_trim` buys a `foot_trim` care task (+1 health/day);
  `drench` needs a ruminant herd the opening farm does not have and a paddock
  parasite load the opening scenario does not create. No seed-1 (or any
  fixed-seed) 365-day run was re-probed; this is an arithmetic conclusion, not
  a measured season result.

## Run parameters recorded for any evidence

| Field | Value |
|---|---|
| Seed | Not re-probed. Illustrative `--seed 1` only. |
| Ruleset | `realism_v1` (`resolveRunConfig`) |
| Livestock detail | `individual` (`resolveLivestockDetail` default) |
| Opening scenario | Canonical opening farm (`buildStartingState`): one `layer` herd `H-001`, 60 head, `valueCents` 48,000, `daysSinceBirth` 126; no `paddocks`; plus the standard crop/machinery opening |
| Active domains | livestock active (H-001); apiary absent; `manage_herd_work` admitted |
| Horizon | 365 days, 4 phases/day (M/A/E/N), 1,460 ticks |
| Runtime probe | Not run (no operator authorisation) |

## Evidence classes used

- `source-verified` — read directly from the current `src/` tree in this pass.
- `committed-artifact` — from files committed in the repo (not re-derived).
- `runtime-probed` — produced by an executed dispatcher run. **None in this report.**
- `historical` — prior report/notes, not current evidence.

## Findings at a glance

| Id | Severity | Title |
|---|---|---|
| HWD-01 | High | Unregistered `NOT_YET_DUE` code becomes `HARNESS_ERROR` + harness fault |
| HWD-02 | Medium | Completion payload reports overtime only, not the posted session cost |
| HWD-03 | Medium | Vaccine cold-chain efficacy never recovers after an outage |
| HWD-04 | Medium | Drench decision has no economic expression on the opening farm |
| HWD-06 | Low | `task` alias declared by the schema is rejected by conditional validation |
| HWD-07 | Low | Weigh fallback gap (`guardian_dog`) and daytime BCS append (`night: true`) |
| HWD-08 | Low | `status` names no enabling tool when no session is booked |
| HWD-09 | Low | Body condition does not reach the welfare index |
| HWD-10 | Low | No alert or deadline for a stale FEC before a drench |
| HWD-11 | Low | Completion does not re-check cash, so a session can settle negative |
| HWD-12 | Low | Observation `herdWork` slice drops `workOrderId` |

Resolved since the previous re-read and re-verified here: **HW-01** (booking
creates a proposed `herd_work` work order plus `activate_work_order` path),
**HW-02** (caller `skill` is echoed in `ignoredArgs` on success), **HW-04**
(`feedHazardLotNotice` → `feedHazardTrigger` from `advanceHerdForTick`),
**HW-05** (species cull weights, `vaccineEfficacy` re-export,
`advanceHerdWorkNight` from `createLaborSystem`), **HWD-05**
(`pruneCompletedHerdSessions`).

## Files

- [01-orientation.md](01-orientation.md) — orientation reads and observability
- [02-booking.md](02-booking.md) — `manage_herd_work action=schedule`
- [03-weigh-sessions.md](03-weigh-sessions.md) — `manage_herd_work action=weigh`
- [04-drench-decisions.md](04-drench-decisions.md) — `manage_herd_work action=drench`
- [05-cold-chain.md](05-cold-chain.md) — fridge, power, efficacy, vaccine routes
- [06-condition-follow-through.md](06-condition-follow-through.md) — BCS, trend, reserves, hazards
- [07-profit.md](07-profit.md) — costs, settlement, NAV, season economics
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes, regression scenarios
- [verification.md](verification.md) — anchor/symbol verification and method

## Method

- Read the required design docs (all non-test Markdown directly under `lat.md/`,
  excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and
  `CHANGELOG.md`).
- Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
  `invokeTool` → handler → engine mutation → scheduler/Night → observation →
  ledger/NAV → invariants → scoring.
- Ran no `bun test`, no full check chain, no live model provider, and no
  dispatcher probe.
- Did not modify `src/`, tests, catalogs, config or `lat.md/`.

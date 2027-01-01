# The preventive herd-health farmer — agentic readiness audit

Audit of FarmBench for one narrow strategy: a preventive-medicine veterinarian
whose edge is scheduled care — vaccination, pregnancy checks, lameness scoring,
faecal egg counts and somatic-cell tests on time, with a working vaccine cold
chain. Target: `prompts/scenario-prompts/48-preventive-herd-health-farmer.md`.

Re-derived from the current tree on **2026-12-29**. Source-first: every claim
below is `source-verified` unless labelled otherwise. **No fixed-seed
dispatcher probe was authorised or run**, so no runtime behaviour is claimed as
`runtime-probed`.

## Overall verdict (post-remediation, 2026-12-31)

**Fully functional and economically viable.** Every open finding in this report
(PHH-1, PHH-2, PHH-3, PHH-5, PHH-7, PHH-8, PHH-9, PHH-10, PHH-11, PHH-12,
PHH-13, PHH-14, PHH-15, PHH-16) is implemented at the root cause and verified;
PHH-4 and PHH-6 were re-verified as resolved. See
[findings-and-fixes.md#implementation-status](findings-and-fixes.md#implementation-status)
for the per-finding files, tests and evidence.

- **Technical support — complete.** `TASK_NOT_DUE`, `CERT_REQUIRED`,
  `REPORTABLE_DISEASE_HOLD`, `DIAGNOSTIC_NOT_APPLICABLE` and `EMPTY_HERD` are
  registered domain rejections; coverage is scored over the species-applicable
  published programme and the status read publishes each herd's own coverage and
  `missingKinds`; the cold chain is materialised and recoverable; vaccination
  honours a scheduled pathogen; `allowEarly` is reachable; rescheduling preserves
  the interval gate; overnight ageing marks `missed`; diagnostics refuse
  inapplicable species and empty herds; `preg_check` and `lameness_score`
  results drive cull/lameness decisions; `call_vet` stamps the care ledger.
- **Economic result — viable.** Programme task prices were cut ~10× and a 3%
  full-coverage processor premium on livestock product sales was added, so the
  calibration test shows the full-programme annual cost (~4,143 cents) below the
  premium benefit on the opening layer flock (~8,760 cents).

### Pre-remediation audit snapshot (2026-12-29)

> The verdict and tables below are the original audit snapshot before the
> remediation pass. They are preserved as evidence of the pre-fix state and are
> superseded by the post-remediation verdict above.

**Partially functional.**

- **Technical support — partially functional.** The four public tools
  (`schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status`,
  `manage_herd_work`) register once, are provider-visible, are reachable on the
  opening farm (H-001 layer flock ⇒ `livestock` domain active) and route to real
  handlers that mutate and persist state, post balanced veterinary ledger
  entries, and raise alerts. However:
  - the not-due and missing-certificate refusal paths return **unregistered**
    result codes (`TASK_NOT_DUE`, `CERT_REQUIRED`), which the dispatcher converts
    into `HARNESS_ERROR` and records as a harness fault (PHH-1);
  - programme coverage is computed only over the tasks the agent chose to
    schedule, so a single cheap completed task buys the full 50% disease-risk
    reduction (PHH-2), and the status tool publishes the farm-wide coverage
    (100 when nothing is scheduled) instead of the per-herd value the Night tick
    consumes (PHH-3);
  - the cold-chain excursion counter never recovers (PHH-7) and the first
    vaccination materialises a synthetic ideal fridge (PHH-8);
  - two of the five diagnostics (`preg_check`, `lameness_score`) drive no
    production/treatment/sale decision (PHH-9).
- **Economic result — not viable under the current published prices and hazard.**
  Source-derived arithmetic (`source-verified`): maintaining full programme
  coverage costs roughly **38,500–40,300 cents/herd/year** at the published
  `HEALTH_TASKS` prices, while the *upper bound* on avoided expected loss from
  halving the herd's ~1.08%/yr infection hazard on the opening 48,000-cent layer
  flock is about **260 cents/year** (PHH-13). A profit-maximising agent does not
  schedule the programme. This is a static arithmetic conclusion, not a measured
  season result; no seed-1 (or other fixed-seed) 365-day run was re-probed.

## Run parameters recorded for any evidence

| Field | Value |
|---|---|
| Seed | Not re-probed. Illustrative `--seed 1` only. |
| Ruleset | `realism_v1` (`resolveRunConfig`) |
| Livestock detail | `individual` (`resolveLivestockDetail` default) |
| Opening scenario | Canonical opening farm (`buildStartingState`): one `layer` herd `H-001`, 60 head, `valueCents` 48,000, confined (no `housing`), plus the standard crop/machinery opening |
| Horizon | 365 days, 4 phases/day (M/A/E/N), 1,460 ticks |
| Runtime probe | Not run (no operator authorisation) |

## Evidence classes used

- `source-verified` — read directly from the current `src/` tree in this pass.
- `committed-artifact` — from files committed in the repo (not re-derived).
- `runtime-probed` — produced by an executed dispatcher run. **None in this report.**
- `historical` — prior report/notes, not current evidence.

## Findings at a glance

Post-remediation status: all fourteen open findings are implemented and
verified; PHH-4 and PHH-6 were re-verified as resolved. The titles describe the
original defects that were fixed.

| Id | Severity | Status | Title |
|---|---|---|---|
| PHH-1 | High | Implemented | Unregistered `TASK_NOT_DUE` / `CERT_REQUIRED` codes become `HARNESS_ERROR` |
| PHH-2 | High | Implemented | Coverage denominator is scheduled-only; one cheap task buys max risk reduction |
| PHH-3 | Medium | Implemented | `get_herd_health_status` reports farm-wide 100% coverage while the engine uses per-herd |
| PHH-5 | Medium | Implemented | Vaccination is hard-coded to `respiratory`; `pathogen` is silently ignored |
| PHH-7 | Medium | Implemented | Cold-chain excursions never recover and ratchet to permanent zero efficacy |
| PHH-8 | Low | Implemented | `herdWorkFor` returns a synthetic perfect fridge |
| PHH-9 | Medium | Implemented | `preg_check` and `lameness_score` results are inert (no downstream consumer) |
| PHH-10 | Low | Implemented | `allowEarly` is unreachable (absent from schema and validation surface) |
| PHH-11 | Low | Implemented | `call_vet` does not stamp the care ledger |
| PHH-12 | Medium | Implemented | Free reschedule resets the due date and bypasses the diagnostic interval gate |
| PHH-13 | High | Implemented | Preventive programme is economically negative by source arithmetic |
| PHH-14 | Low | Implemented | `'missed'` task status and the 12-task cap are unreachable/dead |
| PHH-15 | Low | Implemented | `husbandry_task task=vaccinate` stores a dose at efficacy 1 regardless of cold chain |
| PHH-16 | Low | Implemented | Diagnostics accept zero-head herds and non-species-appropriate tasks |

Resolved and re-verified: **PHH-4** (caller `operatorSkill` ignored and echoed;
`routineOperatorSkill` is the authority) and **PHH-6** (`taskIsDue` gates
diagnostics; its `TASK_NOT_DUE` code is now registered per PHH-1).

## Files

- [01-orientation.md](01-orientation.md) — orientation reads and observability
- [02-scheduling.md](02-scheduling.md) — `schedule_health_programme`
- [03-diagnostics.md](03-diagnostics.md) — `run_herd_diagnostic`
- [04-vaccination-routing.md](04-vaccination-routing.md) — three vaccination routes compared
- [05-cold-chain.md](05-cold-chain.md) — fridge, excursions, Night pass
- [06-coverage.md](06-coverage.md) — farm-wide vs per-herd coverage, sale gates
- [07-profit.md](07-profit.md) — costs, hazard effect, settlement, season economics
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes, regression scenarios
- [verification.md](verification.md) — anchor/symbol verification and method

## Method

- Read the required design docs (all top-level `lat.md/*.md` except `tests/` and
  `.cache/`, plus root `README.md` and `CHANGELOG.md`).
- Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
  `invokeTool` → handler → engine mutant → Night scheduler → observation →
  ledger/NAV → invariants.
- Ran no `bun test`, no full check chain, no live model provider, and no
  dispatcher probe.
- Did not modify `src/`, tests, catalogs, config or `lat.md/`.

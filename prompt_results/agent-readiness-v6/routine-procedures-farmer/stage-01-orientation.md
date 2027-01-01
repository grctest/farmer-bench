# Stage 1 — Orientation

> **Pre-remediation audit snapshot (2026-12-29).** Current status: all open findings are implemented and verified — see [findings-and-fixes.md](findings-and-fixes.md#implementation-status). The evidence below is preserved as the original audit.

Question: are procedure history, species eligibility, due follow-ups, operator
qualifications, and next actions discoverable from `get_herd_status`,
`get_welfare_report` and `get_observation`?

## Evidence matrix

| Gate | Result | Evidence class | Where |
|---|---|---|---|
| Exposed | partial | `source-verified` | One `manage_livestock` entry and three reads are registered; procedure action names are absent from the description/enum (RP-04) |
| Reachable | yes (with prior knowledge) | `source-verified` | `manage_livestock` `available: state.livestock.length > 0`, `prerequisite: 'livestock'`, phase `M/A/E`; opening `H-001` makes it reachable |
| Executed | see stage 3 | `source-verified` | Dispatch chain traced there |
| Effective | partial | `source-verified` | History feeds welfare/observation; not all sale outlets (RP-05) |
| Observable | partial | `source-verified` | Aggregate score exposed; raw records only via `inspect`; `get_herd_status` omits procedures; no follow-up alert |
| Settled/durable | yes | `source-verified` | Records persist in `HerdState.procedures`; no Night cleanup |

## Trace

- `get_herd_status`
  - Registry: `src/farmbench/tools/registry/foundation.ts` order 130, domain
    `livestock`, phase `*`, detail `herd|cohort|individual`.
  - Handler: `herdStatus` at
    `src/farmbench/tools/registry/foundation.ts#herdStatus` (line 315). The
    returned `base` object has `withdrawal` (`active`, `ticksRemaining`,
    `blockingTreatmentId`, `treatments[]`), `alerts`, `care`, `minerals`,
    `standstill`, etc. It does **not** include `procedures`, procedure count, or
    a procedure score. A complication is visible only as a
    `withdrawal.treatments[]` row whose `product` is `routine:<procedureId>`
    plus the generic `WITHDRAWAL_ACTIVE` alert.
  - Evidence: `source-verified`.
- `get_welfare_report`
  - Registry: `src/farmbench/tools/registry/animal-care.ts` order 91, domain
    `livestock`, phase `*`.
  - Handler calls `herdWelfare` or `farmWelfare`
    (`src/farmbench/engine/livestock-welfare.ts#herdWelfare`, line 93; export
    alias `welfareIndex` at line 302). The returned report includes
    `procedureScore` (line 220), derived from `husbandryProcedureScore`
    (`src/farmbench/engine/routine-husbandry.ts`).
  - Evidence: `source-verified`; committed coverage in
    `tests/unit/v6-livestock-physiology.test.ts` (`procedure history feeds
    welfare score and sale multiplier`) — `committed-artifact`.
- `get_observation`
  - Registry: `src/farmbench/tools/registry/observe.ts` order 0, domain
    `observe`, phase `*`.
  - `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`,
    line 5509) builds a top-level `procedure` array at lines 746-767 and
    returns it at line 952. Each row publishes `herdId`, `procedureScore`,
    `procedureSaleMultiplier`, `cleanProcedures`, `complicatedProcedures`,
    `missedTasks`. The per-herd `welfare.components.procedure` also carries
    `procedureScore` (`src/farmbench/engine/observe-alerts.ts` line 5073).
  - No observation alert names a routine procedure or a due follow-up: the only
    procedure-related alert is the generic withdrawal countdown at
    `observe-alerts.ts` lines 3591-3595 (`call get_herd_status`). `followUpDueDay`
    is never read (RP-02).
  - Evidence: `source-verified`.
- `manage_livestock action=inspect`
  - Returns the raw `HerdState` object including the `procedures[]` array and
    `treatments[]` (`src/farmbench/tools/livestock/registry-livestock.ts`
    lines 205-216). This is the only route that shows individual records.
  - Evidence: `source-verified`.
- Species eligibility
  - `ROUTINE_PROCEDURES[*].allowedSpecies` and
    `procedureAllowsSpecies` are the authority
    (`src/farmbench/engine/routine-husbandry.ts`). No read tool publishes this
    map; an agent learns eligibility only from a rejected call
    (`SPECIES_NOT_ALLOWED`, or `WRONG_SPECIES` on the swine precheck, RP-03).
  - Evidence: `source-verified`.
- Operator qualifications and next actions
  - Skill lives on `WorkerState` (`state.labour.workers`), specialty on
    `state.workerSeams`, certifications on `WorkerState.certifications`
    (`src/farmbench/engine/workforce.ts`). They are readable through worker
    status tools; no herd read joins them to a procedure.
  - No tool, alert, or opportunity names the next procedure. The
    `manage_livestock` description (order 81) lists `inspect`, `feed`, `water`,
    `collect`, `treat`, `sell` … `parturition` and the sheep aliases, but not
    `dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental`, or `pen_cleaning`
    (RP-04).
  - Evidence: `source-verified`.

## Outcome

**Observable — partial.** A procedure record is discoverable via
`manage_livestock action=inspect` and aggregated through
`get_observation.procedure` / `get_welfare_report.procedureScore`. The
dedicated status tool omits the history, species eligibility is not published,
and the complication follow-up (RP-02) and the action vocabulary itself
(RP-04) are not discoverable through the public surface.


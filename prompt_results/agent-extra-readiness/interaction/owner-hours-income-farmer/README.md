# Owner hours and ancillary income - agent-readiness audit

Lens: off-farm wages and custom-work income must respect the published
owner-hour limit, while owner fatigue stays an operational workload signal
(not a personal-life simulation). Worker injury and illness are hired-labour
staffing constraints and are explicitly **not** wage gates for this lens.

## Recorded scenario (adopted, not re-probed)

- Fixed seed: `1`
- Ruleset: `realism_v1` (`src/farmbench/runner/run-provenance.ts:69`)
- Opening: canonical opening state
- Horizon: 365 days
- Surface: public tool surface only; **no live model provider invoked**
- Probe status: the fixed-seed dispatcher probe was deliberately skipped per
  operator instruction. **Runtime behavior was not re-probed.** Every finding
  below is **source-verified** against the current checkout; no
  `runtime-probed` claim is made anywhere in this report.

## Verdict

**READY-WITH-GAPS** - 1 high, 2 medium, 3 low. Phase and season caps truncate
and report honestly, and custom-work settlement is once-keyed with completed-work
evidence. But the `record_ancillary_income` owner-hour gate can be skipped
*entirely* for a custom-work call that omits `ownerHours`, and when supplied the
hour value is caller-controlled rather than derived from the published offer.

## Design intent read first (committed-artifact)

- `lat.md/enterprise-economics.md#Ancillary income`
- `lat.md/community-welfare.md#Owner work capacity`
- Finance / tool-plumbing sections: `lat.md/finance.md`,
  `lat.md/tool-plumbing.md`; registry admission via
  `src/farmbench/tools/registry.ts#isAgentAdmitted` and `#providerVisibleTools`.

Each claim below was checked against current source, not taken from the docs.

## Stage documents

| # | Stage | Document | Headline | Verdict |
|---|---|---|---|---|
| 1 | Discovery | [01-discovery.md](01-discovery.md) | `get_owner_status` exposes workload/hours; `record_ancillary_income` is provider-visible. | WORKS |
| 2 | Wage settlement | [02-wage-settlement.md](02-wage-settlement.md) | `offFarmWageCents` folds into gross; posted once per accepted call, capped, `OK`. | WORKS |
| 3 | Hour conflict | [03-hour-conflict.md](03-hour-conflict.md) | `ownerHourConflict` is strict `>12`, but the handler guard is conditional. | WORKS-WITH-GAPS |
| 4 | Custom-work parity | [04-custom-work-parity.md](04-custom-work-parity.md) | Harvest evidence required; `accept_custom_job` is unconditional, `record_ancillary_income` is not. | WORKS-WITH-GAPS |
| 5 | Season and phase caps | [05-season-and-phase-caps.md](05-season-and-phase-caps.md) | Capped amounts are reported in `data`; a zero-headroom call is a silent `OK` no-op. | WORKS |

See [findings-and-fixes.md](findings-and-fixes.md), which severity-ranks every
finding, gives the exact file/symbol fix, and pairs each with a positive and a
negative regression scenario.

## Source-verified findings vs runtime evidence

- **Source-verified** (all findings F1-F6): read directly in
  `src/farmbench/engine/ancillary-income.ts`,
  `src/farmbench/tools/registry/finance.ts`,
  `src/farmbench/engine/custom-job-market.ts`,
  `src/farmbench/engine/labor.ts`,
  `src/farmbench/engine/scheduler/capacity.ts`,
  `src/farmbench/engine/wellbeing-system.ts`,
  `src/farmbench/engine/observe.ts`, `src/farmbench/engine/ledger.ts`, and the
  registry/validation plumbing (`src/farmbench/tools/registry.ts`,
  `registry-types.ts`, `src/farmbench/runner/dispatcher.ts`).
- **Runtime evidence**: none. The fixed-seed dispatcher probe was skipped;
  no code was executed for this audit and no tests were run.
- **Committed-artifact**: design intent quoted from the `lat.md` sections named
  above; used as intent, never as proof of implementation.
- **Historical**: the prior report in this folder (dated 2026-12-16) is treated
  as a lead only. Its findings are re-verified below under
  "Resolved since prior audit" in `findings-and-fixes.md`.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = lat.md
statement; **runtime-probed** = none; **historical** = prior report / CHANGELOG.

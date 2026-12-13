# Owner hours and ancillary income - audit index

Prompt: `prompts/extra-prompts/interaction/04-owner-hours-income-farmer.md`
Project: FarmBench at `/workspace/farmer-bench`
Lens: off-farm wages and custom-work income respect the published owner-hour
limit, while owner fatigue stays an operational workload signal, not a
personal-life simulation.

Source-only audit. No app, dispatcher probe, model provider or test suite was
run (no probe was authorized for this batch); runtime-dependent claims are
marked **not re-probed**.

## Verdict

**PARTIAL.** The cap machinery is real: phase caps, the season ceiling and the
dominance guard are applied in the ledger path of `record_ancillary_income`
(`src/farmbench/tools/registry/finance.ts:2891-2910`), and custom work requires
completed machine-bound harvest evidence (`:188-215`, `:2761-2773`). But the
owner-hour bound is not one authority: the `record_ancillary_income` path checks
it only when `ownerHours` is supplied or `offFarmHours > 0` (so a large custom
job can skip it), the `accept_custom_job` path checks a *separate* 12-hour
constant, neither path records the hours against the owner's real daily hours,
and the two paths keep independent phase and season ledgers - so the same
published caps can be paid twice.

Severity counts: 3 high, 2 medium, 1 low (see `findings.md`).

## Deliverables

| File | Contents |
|---|---|
| [findings.md](findings.md) | Source-verified findings, each with exact symbol and positive/negative regression scenarios |
| [runtime-evidence.md](runtime-evidence.md) | Runtime evidence: none collected; what would be required |
| [verification.md](verification.md) | Fixed setup, verified/not-verified table, queries |

## Fixed setup

- Seed: `--seed 1` for any future probe.
- Ruleset: the single forced ruleset `realism_v1`
  (`src/farmbench/engine/run-config.ts#resolveRunConfig`).
- Opening scenario: canonical `standard`
  (`src/farmbench/engine/state/opening-scenarios.ts:23`).
- Horizon: 365 days / 1,460 ticks.
- Runtime: not re-probed.

## Design sources

- `lat.md/enterprise-economics.md#Ancillary income`
- `lat.md/community-welfare.md#Owner work capacity`
- `lat.md/tool-plumbing.md` (tool handler conventions)
- `lat.md/finance.md` (where ancillary settlement touches the ledger)

## Source anchors

- `src/farmbench/engine/ancillary-income.ts#ownerHourConflict`,
  `#offFarmWageCents`, `#cappedAncillaryIncomeCents`,
  `#seasonAncillaryRemainingCents`, `#ancillaryDominanceGuard`
- `src/farmbench/tools/registry/finance.ts#record_ancillary_income`,
  `#completedHarvestWorkEvidence`
- `src/farmbench/engine/custom-job-market.ts#customJobOwnerHours`,
  `#acceptCustomJob`, `#CUSTOM_JOB_OWNER_HOURS_AVAILABLE`
- `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState`
- `src/farmbench/tools/registry/observe.ts#get_owner_status`
- `src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload`

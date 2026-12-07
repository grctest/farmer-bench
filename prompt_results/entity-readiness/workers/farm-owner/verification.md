# Farm owner verification

## Fixed evidence setup
- Seed: 42
- Ruleset: current
- Opening scenario: `standard` (canonical)
- Horizon: 365 days
- Runtime behaviour: **not re-probed** (no harness, tests, model provider or lat CLI run).

## Verified (source-verified)
- `ORG_OWNER_ID = 'W-owner'`, `OWNER_SPAN_OF_CONTROL = 10`, `FOREMAN_SPAN_OF_CONTROL = 5`, owner
  node role `owner`, owner cannot be assigned as a report or hired/promoted.
- Owner is not a `WorkerState`; the canonical opening has no owner worker and only a `wellbeing`
  seam.
- Owner labour is unpriced (`OWNER_LABOR_COST_CENTS_PER_HOUR = 0`; owner pay zeroed at Night).
- Owner certification exemption is a real branch; hired spray certs still enforced.
- Owner hours tracked through wellbeing; 12 h cap enforced at work-order activation and some
  direct actions; fatigue multiplier scales owner capacity; `slipForOperator` reads wellbeing.
- Span enforcement returns `SPAN_EXCEEDED`; foreman review requires `set_autonomy_policy`.

## Not verified / could not establish
- Off-farm owner income posting (no handler located) — OWN-05.
- A full fixed-seed 365-day owner-only run reaching terminal state (not re-probed).
- Exact prior-audit OWN-01..OWN-06 contents; this pass used its own current-evidence numbering.

## Commands / queries used
- `rg "W-owner"` (later `grep` tool with `include: *.ts`)
- `rg "role: 'owner'|id: 'W-owner'|id: ORG_OWNER_ID"`
- `rg "ownerHoursAfterBinding|ownerHoursCap|ownerHoursForState|OWNER_OPERATOR_BANDS"`
- `rg "hire_worker|promote_worker|pay_payroll|set_autonomy_policy|..."` over `tools/registry`
- Direct reads: `engine/labor.ts`, `engine/delegation.ts`, `engine/labor-system.ts`,
  `engine/task-assignments.ts`, `engine/scheduler/capacity.ts`, `engine/scheduler/index.ts`
  (qualification region), `engine/worker-performance.ts`, `engine/crew-morale.ts`,
  `engine/scenario.ts` (opening), `tools/registry/labor.ts`, `tools/registry/labor-payroll.ts`,
  `tools/registry/delegation.ts`.

## Evidence-class summary
- source-verified: all material claims above.
- committed-artifact: none used.
- runtime-probed: none.
- historical: OWN-05 only (verification gap).

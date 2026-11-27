# Findings and fixes — Field worker

Evidence classes: all findings below are **source-verified** unless marked historical. No runtime probe was executed (no operator authorization); nothing here is claimed as runtime-probed.

| ID | Severity | Finding | Source evidence |
|---|---|---|---|
| FW-01 | Low (stale prior finding) | Prior audit claimed `hire_worker` validates wages against the union of all bands. Current source validates against the role's own catalogue band (`field`→1500–2600). The finding is stale; only the missing-catalog fallback remains. | `src/farmbench/tools/registry/labor.ts:429-466`; `src/farmbench/engine/labour-management.ts:139` |
| FW-02 | Medium | The advertised 1.5× vague-instruction ramp multiplier is a chore-pricing constant (`VAGUE_HOURS_MULTIPLIER`) separate from the 1.25× onboarding capacity factor; `capacityResourcesForState` does not read the 1.5× input. | `task-assignments.ts:190,918`; `scheduler/capacity.ts:194-207`; `labour-ramp.ts:20` |
| FW-03 | Low | `WORKER_SPECIALTIES`/`CERT_EXAM_IDS` are documented as relevant to field work, but no field chore requires a specialty or certification; only `FIELD_WORK_MIN_SKILL` applies. | `task-assignments.ts:55-135`; `workforce.ts:29-34,1104` |
| FW-04 | High | Nightly −12 fatigue recovery is conditional: it is skipped when the worker booked order hours or overtime that day, and night-work exposure adds +5 per outstanding chore instead. A working field hand may never recover. | `labor-system.ts:1015-1025`; `labor.ts:141` |
| FW-05 | Medium | Night settlement accrues wages to `wagesPayableCents` only; cash falls solely through the `pay_payroll` tool, and payroll penalty/comp premium are quoted, not posted, by the night pass. Economic reconciliation must include that tool call. | `labor-system.ts:1052-1056,1193-1221`; `tools/registry/labor-payroll.ts:19` |
| FW-06 | Medium | `soil_test` results are pre-generated and gated by `availableAt` at read time, not a pending result resolved by a night pass; `buildObservation` does not surface ramp day or pending-test latency as described. | `soil-test.ts:343-430`; `tools/registry/field-work.ts:777`; `tools/registry/observe.ts:717` |
| FW-07 | High (verification gap) | No fixed-seed 365-day dispatcher run was authorized; technical support for a full field-worker season and entity profitability are not runtime-probed. | Source-only; no runtime evidence |

## Fix proposals and regression scenarios

- **FW-01** — Fix: update the prior audit text to cite `labor.ts:429-466` and `ROLE_WAGE_BAND`; optionally make `context.catalog` mandatory for wage validation. Positive regression: hire `field` at 2600¢ succeeds, 2601¢ returns `WAGE_OUT_OF_BAND`. Negative: hire `field` at 3200¢ must fail (machinery ceiling must not leak).
- **FW-02** — Fix: either document the 1.5× as chore-pricing-only, or have `capacityResourcesForState` consume a combined ramp×clarity factor. Positive: a vague ramp chore charges 1.25×1.5 hours. Negative: a precise chore charges exactly 1.25× and no 1.5×.
- **FW-03** — Fix: correct the doc note to state field work uses only the skill floor. Positive: a 0.49-skill hand is rejected; negative: a 0.5-skill hand binds without any specialty.
- **FW-04** — Fix: apply `NIGHT_FATIGUE_RECOVERY_POINTS` unconditionally to surviving workers at Night (and treat night-work exposure as an additive debit). Positive: an 11-hour field hand sheds 12 fatigue at Night. Negative: an injured hand does not recover into availability (injury gate holds).
- **FW-05** — Fix: document the two-phase settlement explicitly in `lat.md/machinery-labor.md`. Positive: `pay_payroll` moves `wagesPayableCents` to cash once. Negative: a second `pay_payroll` call with zero payable posts no cash change.
- **FW-06** — Fix: describe `availableAt` read-gating in the design doc, or add a night pass that transitions a pending flag. Positive: a result read before `availableAt` is hidden, after it is visible. Negative: no night pass invents a result before `availableAt`.
- **FW-07** — Fix: obtain operator authorization for a fixed-seed public-dispatcher probe. Positive: a seeded run reaches terminal state with intact invariants. Negative: guard paths (uncertified, out-of-band wage) fail without harness fault.

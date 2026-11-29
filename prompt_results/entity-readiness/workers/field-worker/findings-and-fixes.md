# Findings and fixes — Field worker (re-verified 2026-11-28)

All material claims are `source-verified` against current `src/` at HEAD `b170effb` unless a row says otherwise. No runtime probe was executed (no operator authorization); seed/ruleset/opening/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

| ID | Severity | Status | Evidence class | Finding | Source evidence |
|---|---|---|---|---|---|
| FW-07 | High | open | source-only | No fixed-seed 365-day public-dispatcher run authorized; full-season technical support and entity profitability not runtime-probed. Committed reference artifacts are dated, not proof of today's source. | `source-only; no runtime evidence` |
| FW-02 | Medium | open | source-verified | 1.5× vague-instruction multiplier is chore/ticket pricing, separate from the 1.25× onboarding factor; `capacityResourcesForState` consumes only the reciprocal of 1.25×, so an ignored vague-ramp capacity plan is not visibly short. | `task-assignments.ts:190,918`; `scheduler/capacity.ts:48-55`; `labour-ramp.ts:20,87-95` |
| FW-04 | Medium | partially-fixed | source-verified | Night −12 now applies to ordinary day workers (at Night `orderHours` is forced 0, so the `orderHours===0` gate no longer blocks a hand who worked). Still skipped for overtime (`cycle.overtimeHours>0`), injured hands and outstanding `nightWorkExposure`. | `labor-system.ts:876-893,1020-1030`; `labor.ts:136-141,289` |
| FW-05 | Medium | open | source-verified | Night settles wages to `labour.wagesPayableCents` only; cash debits solely through `pay_payroll`. `payrollPenaltyCents`/`workersCompPremiumCents` quoted in `extendedSystems.labourManagement`, not posted; injury comp claims are now posted to ledger/insurance at Night. | `labor-system.ts:1053-1078,1100-1226`; `tools/registry/labor-payroll.ts` |
| FW-06 | Medium | partially-fixed | source-verified | `soil_test` writes a full pre-generated record gated by `availableAt` at read time (1–3 business days), not a pending flag resolved by Night. Ramp day is now published: `crewPayRampProjection` emits `rampDaysRemaining` in `readiness.crew`; pending latency is not a distinct 'pending' field. | `soil-test.ts:318,399-420,440-451`; `observe-alerts.ts:2201-2212`; `observe.ts:3052` |
| FW-01 | Low | open | source-verified | `field` band 1500–2600¢ enforced from `context.catalog.labour.wage_bands` keyed by `ROLE_WAGE_BAND[field]='field'`; when the dispatcher context omits the catalogue the fallback is only `0 < wage <= 10000`, so a caller can set an out-of-band rate. | `tools/registry/labor.ts:431-469`; `labour-management.ts:139-145`; `catalog/data/labour/labour.json:3-24` |
| FW-03 | Low | open | source-verified | `WORKER_SPECIALTIES`/`CERT_EXAM_IDS` are documented as relevant to field work, but no field chore requires a specialty or certification; only `FIELD_WORK_MIN_SKILL` applies. | `task-assignments.ts:55-135`; `workforce.ts:29-37` |

## Fix proposals and regression scenarios

- **FW-07** — obtain operator authorization for a minimal fixed-seed public-dispatcher probe and record seed/ruleset/opening/horizon. Positive: seeded run reaches terminal state with intact invariants. Negative: guard paths fail with specific codes and no harness fault.
- **FW-02** — either document 1.5× as chore-pricing-only, or have `capacityResourcesForState` consume a combined ramp×clarity factor derived from persisted instruction quality. Positive: a vague ramp chore charges 1.25×1.5 hours and capacity reflects it. Negative: a precise chore charges exactly 1.25× with no 1.5× uplift.
- **FW-04** — if unconditional recovery is desired, apply `NIGHT_FATIGUE_RECOVERY_POINTS` to all surviving employed hands and charge night-work exposure separately. Positive: an 11 h non-overtime hand sheds 12 at Night. Negative: an injured or night-exposed hand is not returned to availability by the −12 rule.
- **FW-05** — document the two-phase settlement (accrue at Night, debit at `pay_payroll`) and comp-claim posting. Positive: one `pay_payroll` call moves payable to cash exactly once. Negative: a second call with zero payable posts no cash change.
- **FW-06** — describe `availableAt` read-gating in the design doc and, if desired, publish a `pendingSoilTests[]` count. Positive: result read before `availableAt` is hidden; after it is visible. Negative: no Night pass invents a result before `availableAt`.
- **FW-01** — make the labour catalogue mandatory in dispatcher context, or fail closed with `CATALOG_REQUIRED` when bands absent. Positive: `field` at 2600¢ with catalog → OK; 2601¢ → `WAGE_OUT_OF_BAND`. Negative: without catalog, 3200¢ must be refused.
- **FW-03** — correct the doc note: field work uses the skill floor only; specialties/certs apply to mapped machine/spray/dairy/care operations. Positive: 0.49-skill hand rejected from field work. Negative: 0.5-skill hand binds field work without a specialty.

## Resolved / now-fixed (verified against current source)

| Prior claim | Resolution | Evidence |
|---|---|---|
| Union-of-all-bands wage bug | **Fixed**: per-role band via `ROLE_WAGE_BAND[field]='field'` when catalog present | `labour-management.ts:139-145`, `tools/registry/labor.ts:431-469` — source-verified |
| `buildObservation` omits ramp day | **Fixed**: `crewPayRampProjection` publishes `rampDaysRemaining` | `observe-alerts.ts:2201-2212`, `observe.ts:3052` — source-verified |
| Night recovery skipped for any booked day hours | **Fixed**: at Night `orderHours` forced to 0; still conditional on overtime/injury/night-work | `labor-system.ts:876-878,1020-1030` — source-verified |

# Findings and fixes — Field worker (renewed analysis, 2026-11-30 current-source trace)

Scope: only Field worker. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 7 finding(s) remain open.

## Open findings

### FW-07 — High — High — No fixed-seed 365-day public-dispatcher run authorized; full-season technical support and entity profitability not runtime-probed. Committed reference artifacts are dated, not proof of today's source.

`source-only; no runtime evidence`

**Fix (exact file/symbol):** obtain operator authorization for a minimal fixed-seed public-dispatcher probe and record seed/ruleset/opening/horizon.
**Positive regression:** seeded run reaches terminal state with intact invariants.
**Negative regression:** guard paths fail with specific codes and no harness fault.

### FW-02 — Medium — Medium — 1.5× vague-instruction multiplier is chore/ticket pricing, separate from the 1.25× onboarding factor; `capacityResourcesForState` consumes only the reciprocal of 1.25×, so an ignored vague-ramp capacity plan is not visibly short.

`task-assignments.ts:190,918`; `scheduler/capacity.ts:48-55`; `labour-ramp.ts:20,87-95`

**Fix (exact file/symbol):** either document 1.5× as chore-pricing-only, or have `capacityResourcesForState` consume a combined ramp×clarity factor derived from persisted instruction quality.
**Positive regression:** a vague ramp chore charges 1.25×1.5 hours and capacity reflects it.
**Negative regression:** a precise chore charges exactly 1.25× with no 1.5× uplift.

### FW-04 — Medium — Medium — Night −12 now applies to ordinary day workers (at Night `orderHours` is forced 0, so the `orderHours===0` gate no longer blocks a hand who worked). Still skipped for overtime (`cycle.overtimeHours>0`), injured hands and outstanding `nightWorkExposure`.

`labor-system.ts:876-893,1020-1030`; `labor.ts:136-141,289`

**Fix (exact file/symbol):** if unconditional recovery is desired, apply `NIGHT_FATIGUE_RECOVERY_POINTS` to all surviving employed hands and charge night-work exposure separately.
**Positive regression:** an 11 h non-overtime hand sheds 12 at Night.
**Negative regression:** an injured or night-exposed hand is not returned to availability by the −12 rule.

### FW-05 — Medium — Medium — Night settles wages to `labour.wagesPayableCents` only; cash debits solely through `pay_payroll`. `payrollPenaltyCents`/`workersCompPremiumCents` quoted in `extendedSystems.labourManagement`, not posted; injury comp claims are now posted to ledger/insurance at Night.

`labor-system.ts:1053-1078,1100-1226`; `tools/registry/labor-payroll.ts`

**Fix (exact file/symbol):** document the two-phase settlement (accrue at Night, debit at `pay_payroll`) and comp-claim posting.
**Positive regression:** one `pay_payroll` call moves payable to cash exactly once.
**Negative regression:** a second call with zero payable posts no cash change.

### FW-06 — Medium — Medium — `soil_test` writes a full pre-generated record gated by `availableAt` at read time (1–3 business days), not a pending flag resolved by Night. Ramp day is now published: `crewPayRampProjection` emits `rampDaysRemaining` in `readiness.crew`; pending latency is not a distinct 'pending' field.

`soil-test.ts:318,399-420,440-451`; `observe-alerts.ts:2201-2212`; `observe.ts:3052`

**Fix (exact file/symbol):** describe `availableAt` read-gating in the design doc and, if desired, publish a `pendingSoilTests[]` count.
**Positive regression:** result read before `availableAt` is hidden; after it is visible.
**Negative regression:** no Night pass invents a result before `availableAt`.

### FW-01 — Low — Low — `field` band 1500–2600¢ enforced from `context.catalog.labour.wage_bands` keyed by `ROLE_WAGE_BAND[field]='field'`; when the dispatcher context omits the catalogue the fallback is only `0 < wage <= 10000`, so a caller can set an out-of-band rate.

`tools/registry/labor.ts:431-469`; `labour-management.ts:139-145`; `catalog/data/labour/labour.json:3-24`

**Fix (exact file/symbol):** make the labour catalogue mandatory in dispatcher context, or fail closed with `CATALOG_REQUIRED` when bands absent.
**Positive regression:** `field` at 2600¢ with catalog → OK; 2601¢ → `WAGE_OUT_OF_BAND`.
**Negative regression:** without catalog, 3200¢ must be refused.

### FW-03 — Low — Low — `WORKER_SPECIALTIES`/`CERT_EXAM_IDS` are documented as relevant to field work, but no field chore requires a specialty or certification; only `FIELD_WORK_MIN_SKILL` applies.

`task-assignments.ts:55-135`; `workforce.ts:29-37`

**Fix (exact file/symbol):** correct the doc note: field work uses the skill floor only; specialties/certs apply to mapped machine/spray/dairy/care operations.
**Positive regression:** 0.49-skill hand rejected from field work.
**Negative regression:** 0.5-skill hand binds field work without a specialty.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| Per-role wage bands / overtime / Night recovery / standing | previously reported | `ROLE_WAGE_BAND` (`labour-management.ts:139-145`), `orderHours=0` at Night (`labor-system.ts:876-893`), `regulatorStandingView` (`reputation.ts:434`), `MAX_SPEND_AUTHORITY_CENTS` (`workforce.ts:839`), `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` (`delegation.ts:39`) | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| FW-01 | Low | OPEN — Low — `field` band 1500–2600¢ enforced from `context.catalog.labour.wage_bands` keyed by ` |
| FW-02 | Medium | OPEN — Medium — 1.5× vague-instruction multiplier is chore/ticket pricing, separate from the 1.25 |
| FW-03 | Low | OPEN — Low — `WORKER_SPECIALTIES`/`CERT_EXAM_IDS` are documented as relevant to field work, but n |
| FW-04 | Medium | OPEN — Medium — Night −12 now applies to ordinary day workers (at Night `orderHours` is forced 0, |
| FW-05 | Medium | OPEN — Medium — Night settles wages to `labour.wagesPayableCents` only; cash debits solely throug |
| FW-06 | Medium | OPEN — Medium — `soil_test` writes a full pre-generated record gated by `availableAt` at read tim |
| FW-07 | High | OPEN — High — No fixed-seed 365-day public-dispatcher run authorized; full-season technical suppo |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.


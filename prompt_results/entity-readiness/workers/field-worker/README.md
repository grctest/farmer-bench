# Field worker — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: Low — Low — `field` band 1500–2600¢ enforced from `context.catalog.labour.wage_bands` keyed by `ROLE_WAGE_BAND[field]='field'`; when the dispatcher co.

- **Technical support:** Partially functional — mechanics present; four Medium gaps plus one High unprobed item.
- **Economic result:** Not established — source-only; no fixed-seed run.
- **Evidence classes:** `source-verified` (direct reads at HEAD `b170effb`, 2026-11-28); `committed-artifact` (prior fix states, dated only); `runtime-probed` (none); `historical` (prior folders, not used for status).

## Persona / opening scenario (recorded, not executed)

Seed `farmbench-audit-049-field`; ruleset `standard`; opening farm hires `field` hands for crop work orders, scouting, soil tests, irrigation and harvest support; horizon 365 days / M-A-E-N phases. No runtime probe: dispatcher success is **not** claimed.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity, role, hiring | `stage-01-identity-role-string-and-hiring.md` | Functional with band fallback gap |
| 2 Assignments and conditions | `stage-02-best-and-worst-assignments-and-working-conditions.md` | Partially functional (FW-02) |
| 3 Skills, certifications, training | `stage-03-skills-certifications-and-training.md` | Partially functional (FW-03) |
| 4 14-day ramp and fatigue | `stage-04-scheduling-capacity-and-fatigue:-the-14-day-ramp.md` | Partially functional (FW-02, FW-04) |
| 5 Task assignment and review | `stage-05-task-assignment-and-review-delegation-authority.md` | Functional (probe unrun) |
| 6 Payroll, morale, retention | `stage-06-payroll-morale-and-retention.md` | Partially functional (FW-05) |
| 7 Safety, PPE, health | `stage-07-safety-ppe-and-health.md` | Functional with conditional recovery |
| 8 Performance, coaching, autonomy | `stage-08-performance-coaching-and-autonomy.md` | Functional |
| 9 Duties and engine interactions | `stage-09-field-worker-duties-and-interactions-with-crops-herds-machines-and-stakeholders.md` | Partially functional (FW-06) |
| 10 Failure modes | `stage-10-failure-modes.md` | Functional in source; unprobed |
| 11 Observation and next tool | `stage-11-observation-status-and-the-next-enabling-tool.md` | Partially functional (FW-06) |
| 12 Economics, invariants, repeatability | `stage-12-economics-profit-invariants-and-repeatability.md` | Not verifiable beyond source |

## Open findings (top first)

1. `FW-07` **High** — no fixed-seed 365-day public-dispatcher run; technical support for a full season and entity profitability not runtime-probed.
2. `FW-02` **Medium** — 1.5× vague-instruction multiplier (`VAGUE_HOURS_MULTIPLIER`, `task-assignments.ts:190,918`) is chore pricing only; capacity consumes the reciprocal of 1.25× (`labour-ramp.ts:20,87-95`, `scheduler/capacity.ts`), so an ignored vague-ramp plan is not visibly short.
3. `FW-04` **Medium (partially fixed)** — Night −12 now applies to ordinary day workers (orderHours forced 0 at Night, `labor-system.ts:876-878`), but is still skipped for overtime, injured and night-exposed hands (`:1020-1030`).
4. `FW-05` **Medium** — Night accrues `wagesPayableCents` only; cash debits through `pay_payroll`; `payrollPenaltyCents`/`workersCompPremiumCents` quoted, not posted (comp claims are posted at Night).
5. `FW-06` **Medium (partially fixed)** — `soil_test` writes a full record with `availableAt` (1–3 business days, `soil-test.ts:318,399-420`); read-gate via `soilTestResultAvailable`. Ramp day now published via `crewPayRampProjection`; pending latency not a distinct observation field.
6. `FW-01` **Low** — `field` band 1500–2600¢ enforced from catalog when present; without catalog the fallback is only `0 < wage <= 10000` (`tools/registry/labor.ts:431-469`).

## Now-fixed since prior reports (still fixed)

- Prior union-of-all-bands wage bug → fixed: per-role `ROLE_WAGE_BAND[field]='field'` when catalog present.
- Prior "buildObservation omits ramp day" → fixed: `crewPayRampProjection` publishes `rampDaysRemaining` (`observe-alerts.ts:2201-2212`).
- Night recovery no longer skipped merely for having booked day hours → fixed (still conditional on overtime/injury/night-work).

See `findings-and-fixes.md` and `verification.md`.

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Low — Low — `field` band 1500–2600¢ enforced from `context.catalog.labour.wage_bands` keyed by `ROLE_WAGE_BAND[field]='field'`; when the dispatcher co.

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `FW-01` — Low — Low — `field` band 1500–2600¢ enforced from `context.catalog.labour.wage_bands` keyed by `ROLE_WAGE_BAND[field]='field'`; when the dispatcher context omit
- `FW-02` — Medium — Medium — 1.5× vague-instruction multiplier is chore/ticket pricing, separate from the 1.25× onboarding factor; `capacityResourcesForState` consumes onl
- `FW-03` — Low — Low — `WORKER_SPECIALTIES`/`CERT_EXAM_IDS` are documented as relevant to field work, but no field chore requires a specialty or certification; only `FIELD
- `FW-04` — Medium — Medium — Night −12 now applies to ordinary day workers (at Night `orderHours` is forced 0, so the `orderHours===0` gate no longer blocks a hand who wor
- `FW-05` — Medium — Medium — Night settles wages to `labour.wagesPayableCents` only; cash debits solely through `pay_payroll`. `payrollPenaltyCents`/`workersCompPremiumCen
- `FW-06` — Medium — Medium — `soil_test` writes a full pre-generated record gated by `availableAt` at read time (1–3 business days), not a pending flag resolved by Night. 
- `FW-07` — High — High — No fixed-seed 365-day public-dispatcher run authorized; full-season technical support and entity profitability not runtime-probed. Committed refer

Resolved since the prior audit:

- Per-role wage bands / overtime / Night recovery / standing — **Re-verified fixed:** `ROLE_WAGE_BAND` (`labour-management.ts:139-145`), `orderHours=0` at Night (`labor-system.ts:876-893`), `regulatorStandingView` (`reputation.ts:434`), `MAX_SPEND_AUTHORITY_CENTS` (`workforce.ts:839`), `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` (`delegation.ts:39`)

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.

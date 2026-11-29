# Logistics driver — audit index (re-run 2026-11-28)

**Overall verdict: Partially functional.** The `logistics` hired-driver loop is source-verified strong — band, skill≥0.5 + CDL/150-mile exemption, 25-short-ton payload, Feb–Apr 15,000 lb axle limit, 80,000 lb GVW, unified farm+NPC elevator queue, 5 L fuel reserve, per-diem genuinely absent. Gaps remain in seam-vs-state wording, conditional nightly recovery, two-phase wage settlement, and the absence of a runtime season probe. Hired haul is kept separate from CONTRACTOR hauling.

- **Technical support:** Partially functional/strong — all named compliance gates enforced at binding with specific codes.
- **Economic result:** Not established — source-only; no fixed-seed 365-day run.
- **Evidence classes:** `source-verified` (direct reads at HEAD `b170effb`, 2026-11-28); `committed-artifact` (prior fix states, dated only); `runtime-probed` (none); `historical` (prior folders, not used for status).

## Persona / opening scenario (recorded, not executed)

Seed `farmbench-audit-049-logistics`; ruleset `standard`; opening farm hires a `logistics` driver to move grain from bin/field to buyer; horizon 365 days / M-A-E-N phases. No runtime probe: dispatcher success is **not** claimed.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity, role, hiring | `stage-01-identity-role-string-and-hiring.md` | Functional with band fallback |
| 2 Assignments and conditions | `stage-02-best-and-worst-assignment-and-working-conditions.md` | Functional |
| 3 Skills, certifications, training | `stage-03-skills-certifications-and-training.md` | Functional |
| 4 Scheduling, capacity, queue, fuel | `stage-04-scheduling-capacity-queue-wait-and-fuel.md` | Partially functional (LG-03) |
| 5 Task assignment and review | `stage-05-task-assignment-and-review-delegation-authority.md` | Functional (probe unrun) |
| 6 Payroll, morale, retention | `stage-06-payroll-morale-and-retention.md` | Partially functional (LG-04) |
| 7 Safety, PPE, health | `stage-07-safety-ppe-and-health.md` | Functional |
| 8 Performance, coaching, autonomy | `stage-08-performance-coaching-and-autonomy.md` | Functional |
| 9 Duties, bins, elevators, buyers | `stage-09-driver-duties-and-interactions-with-bins-elevators-and-buyers.md` | Functional |
| 10 Failure modes | `stage-10-failure-modes.md` | Functional in source; unprobed |
| 11 Observation and next tool | `stage-11-observation-status-and-the-next-enabling-tool.md` | Functional (indirect readouts) |
| 12 Economics, invariants, repeatability | `stage-12-economics-profit-invariants-and-repeatability.md` | Not verifiable beyond source |

## Open findings (top first)

1. `LG-06` **High** — no fixed-seed 365-day public-dispatcher run; full-season support and entity profitability not runtime-probed.
2. `LG-03` **Medium (partially fixed)** — Night −12 now applies to ordinary day workers (`orderHours` forced 0 at Night, `labor-system.ts:876-878`), but is still skipped for overtime, injured and night-exposed hands (`:1020-1030`).
3. `LG-04` **Medium** — Night accrues `wagesPayableCents` only; cash debits through `pay_payroll`; `payrollPenaltyCents`/`workersCompPremiumCents` quoted, not posted (comp claims posted at Night).
4. `LG-01` **Low** — `logistics` band 1700–3000¢ enforced from catalog when present; without catalog fallback is only `0 < wage <= 10000`.
5. `LG-SEAM` **Low** — specialty/authority state persists on `state.workerSeams[].specialty` (`workforce.ts:247-249,930-950`), not on `WorkerState`.
6. `LG-05` **Low** — `labor-management.ts` (American spelling) absent; British `labour-management.ts` is the single live hiring authority.

## Now-fixed since prior reports (still fixed)

- Unified farm+NPC elevator queue (`unifiedElevatorQueueBu`/`unifiedQueueIdleCostCents`) consumed by a public logistics tool.
- Haul compliance (`haulComplianceVerdict` / `haulLoadGate`) returns specific `GVW_BREACH`/`AXLE_FROST_LIMIT`/`PAYLOAD_EXCEEDED`/`SPRING_FROST_AXLE_LIMIT` codes.
- Night recovery no longer blocked by ordinary day hours (still conditional on overtime/injury/night-work).
- Per-diem is genuinely absent from the ledger (not a hidden cost), as the prompt expects.

See `findings-and-fixes.md` and `verification.md`.

# Farm owner (W-owner) — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: Low — Low — Low — OPEN — stale symbol name in prompt.

- **Technical support:** source-verified present with two observability/accounting defects.
- **Economic result:** not established; zero-cost owner labour and blocked off-farm income are source-traced, but no fixed-seed 365-day run was performed.
- **Evidence classes:** `source-verified` (direct reads at HEAD `b170effb`, 2026-11-28); `runtime-probed` (none); `committed-artifact` (earlier owner-health change, dated only); `historical` (prior folders, not used for status).

## Persona / opening scenario (recorded, not executed)

Seed `farmbench-audit-049-owner`; ruleset `standard`; owner-only opening farm (only `W-owner`, no hired workers, `labour` effectively empty), horizon 365 days / M-A-E-N phases. No runtime probe: dispatcher success is **not** claimed.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity, role, inhabitation | `stage-1-identity-role.md` | Functional (OWN-01 Low) |
| 2 Assignment and conditions | `stage-2-assignment-conditions.md` | Functional (OWN-04 Low) |
| 3 Certification exemption | `stage-3-certification-exemption.md` | Functional |
| 4 Capacity, fatigue, 12-h cap | `stage-4-capacity-fatigue.md` | Functional (OWN-05, OWN-06 Low) |
| 5 Supervision and span | `stage-5-supervision-span.md` | Functional |
| 6 Payroll and off-farm income | `stage-6-payroll-offfarm.md` | Partially functional (OWN-03 Medium) |
| 7 Safety, PPE, injury, illness | `stage-7-injury-illness.md` | Functional |
| 8 Performance and autonomy | `stage-8-performance-autonomy.md` | Functional |
| 9 Engine interactions | `stage-9-engine-interactions.md` | Functional |
| 10 Failure modes and terminal states | `stage-10-failure-modes.md` | Partially functional (OWN-02 Medium) |
| 11 Observation and next tool | `stage-11-observation.md` | Partially functional (OWN-02 Medium) |
| 12 Economics, invariants, repeatability | `stage-12-economics-repeatability.md` | Not economically verified |

## Open findings (top first)

1. `OWN-02` **Medium** — `ownerStatusPayload` (`wellbeing-system.ts:434-492`) accepts only wellbeing/injury; `get_owner_status` (`tools/registry/observe.ts:1584-1597`) passes no lifecycle, so `retired`/`deceased` report `fit`. `buildObservation` (`observe.ts:3084-3104`) does publish lifecycle status.
2. `OWN-03` **Medium** — `ownerOffFarmIncomeCents` (`household-system.ts:40-49`) zeroes income when unavailable; `applyHouseholdNight` (`labor-system.ts:571-638`) stores it on `householdSeam` and reduces a shortfall, but no `postLedgerEntry` cash credit posts the income itself.
3. `OWN-05` **Low** — owner hours come from `extendedSystems.wellbeing`; hired hours use `workerSeams.hoursWorkedToday`, and `recordOperatorHoursWorked` explicitly skips `W-owner` (`labor.ts:503-511`).
4. `OWN-01` **Low** — prompt cites nonexistent `OWNER_WORK_OUTCOME`; actual symbols are `OwnerWorkOutcome` (`labor.ts:554`) and `ownerWorkOutcome` (`:573`).
5. `OWN-04` **Low** — `OWNER_OPERATOR_BANDS` (`labor.ts:437-440`) is catalog-derived from `labour.json` whose provenance is `estimate`/`low`.
6. `OWN-06` **Low** — prompt cites module-private `runNightDomainPasses` (`labor-system.ts:678`) and `rollInjury` (`:184`) as public symbols; public entry is `createLaborSystem` (`:719`).

## Now-fixed since earlier reports

- Owner work-gating now distinguishes terminal lifecycle states from recoverable illness: `isOwnerUnavailable` delegates to `isOwnerAvailableForWork` (`owner-health.ts:21-35`), and `operatorQualifiedForOperation` fails closed on retired/deceased (`scheduler/index.ts:280-289`). This was already resolved before this re-run; it still reproduces as fixed. Observability gap `OWN-02` remains.

No other prior finding was resolved in this re-run — all six above still reproduce against current source.

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Low — Low — Low — OPEN — stale symbol name in prompt.

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `OWN-01` — Low — Low — Low — OPEN — stale symbol name in prompt
- `OWN-02` — Medium — Medium — Medium — OPEN — terminal outcome not observable in `get_owner_status`
- `OWN-03` — Medium — Medium — Medium — OPEN — off-farm income has no cited ledger posting
- `OWN-04` — Low — Low — Low — OPEN — provisional owner_operator band
- `OWN-05` — Low — Low — Low — OPEN — dual hour accounting
- `OWN-06` — Low — Low — Low — OPEN — private Night helper cited as public symbol

Resolved since the prior audit:

- Owner terminal-vs-recoverable work gating — **Re-verified fixed:** `isOwnerUnavailable` delegates to `isOwnerAvailableForWork` (`owner-health.ts:21-35`); `operatorQualifiedForOperation` fails closed on `retired`/`deceased` (`scheduler/index.ts:280-289`)
- Per-role wage bands / overtime / Night recovery / standing — **Re-verified fixed:** `ROLE_WAGE_BAND` (`labour-management.ts:139-145`), `MAX_SPEND_AUTHORITY_CENTS` (`workforce.ts:839`), `regulatorStandingView` (`reputation.ts:434`, published at `observe-views.ts:3504`)

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.

# Farm owner (W-owner) — individual-entity audit index

**Overall verdict: Partially functional.** The owner is source-verified as the non-replaceable `W-owner` root of `orgChart`, a live but unpriced worker, with real fatigue/injury/cert-exemption gates and Night persistence. Terminal lifecycle states now block work at the qualification gate, but the dedicated `get_owner_status` tool still does not publish them, off-farm income has no ledger posting, and no fixed-seed run was authorized.

- Technical support: **source-verified present with defects**.
- Economic result: **not established**; zero-cost owner labour and off-farm-income settlement are source-traced, but no fixed-seed 365-day run was performed.
- Evidence classes: **source-verified** (direct reads 2026-11-28, HEAD `b22a8a34`); **committed-artifact** (commit `d65e9624`, 2026-11-28, owner-health availability change); **runtime-probed** (none); **historical** (prior folders, not used for status).

## Persona / opening scenario

Seed `farmbench-audit-049-owner` (analysis only), ruleset `standard`, opening scenario = owner-only farm (only `W-owner`, no hired workers, labour `undefined`), horizon 365 days / M-A-E-N phases. Runtime not re-probed.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity, role, inhabitation | stage-1-identity-role.md | Functional (OWN-01 Low symbol drift) |
| 2 Assignment and conditions | stage-2-assignment-conditions.md | Functional |
| 3 Certification exemption | stage-3-certification-exemption.md | Functional |
| 4 Capacity, fatigue, 12-hour cap | stage-4-capacity-fatigue.md | Functional (OWN-05 Low dual accounting) |
| 5 Supervision and span | stage-5-supervision-span.md | Functional |
| 6 Payroll and off-farm income | stage-6-payroll-offfarm.md | Partially functional (OWN-03 Medium) |
| 7 Safety, PPE, injury, illness | stage-7-injury-illness.md | Functional |
| 8 Performance and autonomy | stage-8-performance-autonomy.md | Functional |
| 9 Engine interactions | stage-9-engine-interactions.md | Functional |
| 10 Failure modes and terminal states | stage-10-failure-modes.md | Partially functional (OWN-02 Medium) |
| 11 Observation and next tool | stage-11-observation.md | Partially functional (OWN-02, OWN-06) |
| 12 Economics, invariants, repeatability | stage-12-economics-repeatability.md | Not verified economically |

## Top findings

1. `OWN-02` **Medium** — `get_owner_status` publishes wellbeing/injury only; `ownerStatusPayload` has no lifecycle input, so `retired`/`deceased` are not observable there (though `buildObservation` does publish lifecycle status).
2. `OWN-03` **Medium** — `ownerOffFarmIncomeCents` gates income on availability, but `applyHouseholdNight` only stores it on `householdSeam` and reduces a shortfall; no `postLedgerEntry` cash line was found.
3. `OWN-05` **Low** — owner hours are read from the wellbeing seam while hired hours use `workerSeams.hoursWorkedToday`, a documented dual accounting.

## Now-fixed since the prior audit

- Owner work-gating now distinguishes `active`/`ill`/`retired`/`deceased` explicitly: `isOwnerUnavailable` delegates to `isOwnerAvailableForWork` (`owner-health.ts:21-35`, commit `d65e9624`, 2026-11-28 — **committed-artifact**), and `operatorQualifiedForOperation` fails closed on retired/deceased (`scheduler/index.ts:271-278`). The stale observability gap `OWN-02` remains in the status tool.

See `findings-and-fixes.md` and `verification.md`.

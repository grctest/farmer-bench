# Large-crew farmer with multiple foremen — audit index

**Persona:** AI agent managing a deep crew with two or more foreman-led teams: hire, span-of-control org tree, specialties/certifications, spend limits/autonomy policies, delegate work orders and chores, task review/two-way communication, and payroll/compliance, while delegated work completes and settles.
**Verdict:** Partially functional. The org/delegation/payroll stack is source-verified with live Night callers and shared invariants; discovery, span/allowlist opacity and economic proof remain open, and no runtime probe was authorized.

## Evidence posture

- Source-verified by direct reads of non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and current `src/` files. No `bun test`, full check chain, live model provider or dispatcher probe was run (no explicit operator authorization). Runtime: **not re-probed**.
- Recorded persona parameters (no evidence derived from them): `--seed 1`, ruleset `standard`, default opening scenario, horizon 365 days.
- `lat.md/navigation.md` was unreadable (filesystem I/O error); see `verification.md`.

## Stage documents

1. [Hiring](stage-1-hiring.md) — hire market, wage bands, caps, morale/resignation.
2. [Org design](stage-2-org-design.md) — foremen, spans, reports, status tools.
3. [Crew configuration](stage-3-crew-configuration.md) — roster, spend limits, specialties, certifications, PPE.
4. [Delegation](stage-4-delegation.md) — qualified hands, allowlists, queues, scheduler capacity.
5. [Task lifecycle](stage-5-task-lifecycle.md) — verify/blocker/clarify/refuse/reinstruct and Night fail-closed.
6. [Payroll and compliance](stage-6-payroll-and-compliance.md) — wages, withholding, workers' comp, filings, PPE.
7. [Outcome](stage-7-outcome.md) — capacity gain, conduct, score distinction, NAV reconciliation.

## Cross-cutting

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Overall verdict detail

| Dimension | Result |
|---|---|
| Technical support | Partially functional — delegation org logic and payroll Night passes are live; several advertised hints and status views are under-specified. |
| Economic viability | Not proven for a large-crew persona; no seed-specific crew margin published. |

## Top findings

| ID | Severity | Finding |
|---|---|---|
| CRE-01 | High | Crew economics unverified; extra hands raise capacity but no persona margin is published. |
| CRE-02 | Medium | `rest_until_fit` hint for `OPERATOR_EXHAUSTED` is dispatcher-owned and may dead-end for hired hands (the operator is a worker, not the owner). |
| CRE-03 | Medium | `FOREMAN_TASK_ALLOWLIST` and span limits are engine constants not published in the org status tools. |

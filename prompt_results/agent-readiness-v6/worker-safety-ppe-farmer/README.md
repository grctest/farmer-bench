# Prompt: The worker-safety and PPE farmer

Static source audit for `prompts/scenario-prompts/46-worker-safety-ppe-farmer.md`, re-derived from the current tree on 2026-12-29. Runtime behaviour was **not** re-probed (no fixed-seed dispatcher run was authorised).

## Verdict (post-remediation, 2026-12-31)

**Functional and remediated** — every open finding in [findings-and-fixes.md](findings-and-fixes.md) (F-01..F-08) is implemented in the current source and covered by targeted regression tests. No finding remains open.

- Technical support: **functional** — certification exams, PPE purchasing/coverage factor, heat/strain/fatigue shift gates, bin-entry parity (shared structure dust gate), filing liability preview parity, inspection scheduling (per-year idempotent) and disclosure, external-labor gating for `manage_workforce action=hire`, safety-status injury/comp/notice observability and the bin-entry denial description are all in place.
- Economic result: **not verified** — no fixed-seed 365-day season run was executed; the source-arithmetic economic caveat below remains a persona-level risk rather than a source defect.

### Pre-remediation audit snapshot (2026-12-29)

The original audit verdict below is preserved for provenance; its defects have since been remediated.

- **Partially functional** — all seven safety/PPE/compliance stages are registered and implemented through live engine authorities, but several concrete defects remain (bin-entry parity gap, an uncalibrated heat readout, missing injury/comp observability, a dead inspection authority and a filing-liability arithmetic mismatch).
- Technical support: **partially functional** — the core certification, PPE, heat/strain, bin-entry, filing, payroll and settlement loops exist end-to-end in source; the defects in [findings-and-fixes.md](findings-and-fixes.md) are partial-parity and observability gaps rather than missing core loops.
- Economic result: **not verified** — no fixed-seed 365-day run was executed. Source arithmetic shows the per-certification and per-PPE costs and the injury/comp penalty bands, but profitability of this persona is not established.

## Evidence classes

- `source-verified` — established from the current source (the evidence class for every material claim in this pass).
- `committed-artifact` — not used for current status.
- `runtime-probed` — none. A schema/validation introspection of `exportToolSchemas()` and `validateToolArgs()` was executed (see [verification.md](verification.md)); that is a static interface check, not a season probe.
- `historical` — prior report IDs only; not relied on for current status.

## Report contents

- [verification.md](verification.md) — anchor verification, schema introspection, and evidence summary
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and positive/negative regression scenarios
- [01-orientation.md](01-orientation.md) — orientation read tools
- [02-certification.md](02-certification.md) — certification, exams and task gates
- [03-ppe.md](03-ppe.md) — PPE purchase, allocation and hazard factor
- [04-heat-ergonomics.md](04-heat-ergonomics.md) — heat, fatigue, strain, shift bounds and rest
- [05-bin-entry.md](05-bin-entry.md) — confined-space bin entry parity and consequences
- [06-employment.md](06-employment.md) — labour filings, payroll, comp and Night settlement
- [07-profit.md](07-profit.md) — spend, injury, claim and NAV reconciliation

## Method

- Scope: source-first audit of the public tool surface and its engine/scheduler/Night callers, per the prompt's section 3 gates.
- Docs read: the non-test files directly under `lat.md/`, root `README.md` and `CHANGELOG.md`.
- No source, tests, catalog, configuration or `lat.md/` file was modified.
- Every named public tool's provider schema was read from `exportToolSchemas()`, and the positional argument validation path was exercised through `validateToolArgs()` only (no dispatcher, no season).

## Residual open notes carried from the prompt

- WS-03 (`set_worker_schedule` provider schema) is **resolved** in current source: the generated provider schema now exposes `shiftHours`, `timeOffDays`, `housing` and `escalation_contact`/`escalationContact`.
- WS-04 (`get_safety_status` missing worker injuries and workers-comp claims) is **resolved** in this remediation; see F-03 and the post-remediation verdict above.


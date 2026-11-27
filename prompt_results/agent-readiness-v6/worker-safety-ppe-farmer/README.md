# Worker-safety and PPE farmer — agent readiness v6

## Overall verdict

**Partially functional.** Worker certification, PPE purchase, heat/ergonomic injury rolls, bin-entry gating, compliance filing and payroll are wired to real state and cash in current source. Safety remains hard to play proactively: inspection schedule/complete helpers have no public tool, `get_safety_status` is thin, certification discounts are narrow, and safety has no opportunity seam. Economic viability is **not verifiable** without a runtime run.

- Technical support: Partial — the injury/compliance loop is live but under-observable and partly unwired.
- Economic result: Not verifiable — no fixed-seed run executed; committed artifacts show seed 1 unprofitable and no safety band.

## Scope

One narrow strategy: an injury-prevention manager certifying operators, stocking PPE, managing heat/ergonomics, gating bin entries and filing employment paperwork over 365 days. Out of scope: skill training, hiring-market depth, agronomy, marketing, home life (prompt section 5).

## Method and evidence

Read the assigned prompt in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source. Traced registry → schemas → dispatcher → handlers → engine → Night → observation → ledger/scoring → invariants. Prior v4 material used only as leads after current-source analysis. No tests, check chain, CLI commands, scripts, probes or live providers were run.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 2 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Certification | Partially functional | [stage-2-certification.md](stage-2-certification.md) |
| 3 PPE | Partially functional | [stage-3-ppe.md](stage-3-ppe.md) |
| 4 Heat and ergonomics | Partially functional | [stage-4-heat-and-ergonomics.md](stage-4-heat-and-ergonomics.md) |
| 5 Bin entry | Partially functional | [stage-5-bin-entry.md](stage-5-bin-entry.md) |
| 6 Employment | Partially functional | [stage-6-employment.md](stage-6-employment.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **WSP-2 (Medium):** `scheduleSafetyInspection`/`completeSafetyInspection` exist in `src/farmbench/engine/safety.ts:225,260` with no public tool caller.
- **WSP-4 (Medium):** `rollInjury` in `src/farmbench/engine/labor-system.ts:112-114` discounts only two certifications, and `ergonomicInjuryRate` ignores PPE/cert.
- **WSP-6 (Low):** `get_safety_status` reports `hazards` as an incident count (`src/farmbench/tools/registry/observe.ts:1162`) with no PPE/heat summary.
- **WSP-7 (Low):** safety is absent from the profit-opportunity catalog.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

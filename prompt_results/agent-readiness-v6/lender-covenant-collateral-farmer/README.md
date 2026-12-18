# Audit index — the lender-covenant and collateral farmer (v6 re-run)

**Prompt:** `prompts/scenario-prompts/43-lender-covenant-collateral-farmer.md`
**Audit mode:** source-first, current-codebase re-verification. No tests, no dispatcher/LLM probe, no source mutation.

## Overall verdict

| Result | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — the lender/collateral/credit loop is wired end-to-end in current source, but two advertised capabilities have a real reachability/authority defect (sticky global consent; missing `get_lender_status` what-if/guarantee schema keys). |
| Economic viability of this persona | **Not verifiable** — source-only; no fixed-seed run was executed, and profitability cannot be derived from arithmetic alone. Published counterfactual artifacts are dated, seed-3 evidence for other lenses, not proof of this persona's season. |

## Findings summary

| ID | Severity | Title |
|---|---|---|
| LEND-01 | **High** | Global, unscoped `lender_consent:new_debt` marker permanently bypasses the `no_new_debt` covenant after one consented draw |
| SCHEMA-01 | **High** | `get_lender_status` generated read schema drops `whatIf`, `guaranteePct`, `guaranteedAmountCents`, `baseRateBps` and covenant what-if keys; the stage-5 guarantee quote is not reachable |
| PLEDGE-01 | Medium | `request_credit collateralId=...` records a pending pledge for an unvalidated id; settlement mints a phantom pledge marker |
| OBS-01 | Medium | `get_upcoming_obligations` hides day-275/day-306 lender deadlines when the farm has no term loan |
| RATING-01 | Medium | `record_returned_payment` is a self-callable, uncorroborated rating-downgrade + supplier-hold + fee posting, unlike the advisory-only `record_credit_denial` |
| IDEM-01 | Low | Repeated `pledge_collateral`/`release_lien` calls re-emit duplicate notices despite idempotent marker writes |

Counts: **0 Critical, 2 High, 3 Medium, 1 Low.**

## Stage documents

1. [01-orientation.md](01-orientation.md) — `get_lender_status`, `get_credit_status`, `get_upcoming_obligations`
2. [02-covenant-tests.md](02-covenant-tests.md) — read-only previews vs Night check, remedy/cure/default
3. [03-collateral.md](03-collateral.md) — pledge, payoff, release, borrowing base, lien-sale guards
4. [04-review-windows.md](04-review-windows.md) — filing, completeness, rollover, freeze/recovery
5. [05-guarantees.md](05-guarantees.md) — `request_credit product=government_guaranteed` vs what-if quote
6. [06-distress-interaction.md](06-distress-interaction.md) — micro-credit, returned payment, holds, denials
7. [07-credit-access.md](07-credit-access.md) — applications → disbursements → debt → NAV reconciliation

## Cross-cutting

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, exact file/symbol fixes, positive/negative regressions, and **"Resolved since prior audit"**
- [verification.md](verification.md) — evidence classes, seed/ruleset/opening/horizon disclosure, gate matrix, and what was **not** re-probed

## Evidence legend

- **source-verified** — derived by reading current source and design docs in this session.
- **committed-artifact** — a checked-in dated artifact; not proof of today's behavior.
- **runtime-probed** — none in this audit (operator forbade tests; fixed-seed dispatcher probe not authorized).
- **historical** — a prior-audit lead used only as a probe suggestion, never as status proof.

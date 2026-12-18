# EQIP cost-share (`eqip`) entity audit — current-source re-verification

- Prompt: `prompts/plan-prompt/program-08-eqip-cost-share.md`
- Re-run: 2026-12-18. All files in this folder were overwritten from current source; earlier text is retained only as a historical lead.
- Evidence frame (persona): fixed seed **7**, ruleset **standard**, **default opening scenario**, horizon **365 days / 4 phases (1,460 ticks)**. The frame is recorded, not executed. No fixed-seed dispatcher probe was authorized, so runtime behavior was **not re-probed**.
- Evidence classes: every current statement below is **source-verified** from the files and symbols in [verification.md](verification.md). Statements attributed to the previous report are **historical**. No **runtime-probed** or **committed-artifact** claim is made, and no seed-1 or reference-profitability result is assumed to prove this entity.

## Overall verdict

**Partially functional.**

- **Technical support:** 0 Critical, 2 High, 4 Medium, 3 Low open findings. One program definition, a preapproval tool and a claim tool are live; the 50% share, the calibrated per-acre midpoint cap, the CRP conflict, the state-bound claim key, the once-paid marker and the receivable→cash lag are wired and reachable through `apply_grant` / `apply_eqip_preapproval`. Two High defects remain open: preapproval carries no chronology (a retroactive preapproval satisfies the claim), and the eligible-cost basis accepts any completed work order on the field with expense debits.
- **Economic result:** not established. Source arithmetic proves the formula `payment = round(min(eligibleCost × 50%, acres × 3800c))` and that a single `grant_payment` settles once, but a source-only audit cannot prove a dispatcher path succeeds or that a seeded run profits.

## Scope

This audit covers only the `eqip` program and its payment path. Other programs are examined solely where CRP stacking depends on them. Hired labour and contractors are capacity inputs, not audited management simulations. Source, tests, catalogs, configuration and `lat.md/` were not modified; no tests or check chains were run.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Program identity | Pass (with lag-authority caveat) | [stage-1-program-identity.md](stage-1-program-identity.md) |
| 2 | Preapproval | Partial | [stage-2-preapproval.md](stage-2-preapproval.md) |
| 3 | Conservation gate | Partial | [stage-3-conservation-gate.md](stage-3-conservation-gate.md) |
| 4 | Stacking conflict | Pass (with acreage-scope caveat) | [stage-4-stacking-conflict.md](stage-4-stacking-conflict.md) |
| 5 | Payment and provenance | Partial | [stage-5-payment-and-provenance.md](stage-5-payment-and-provenance.md) |

## Findings index

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

| ID | Severity | Short title | Status |
|---|---|---|---|
| EQ-03 | High | Preapproval can be obtained after practice work | Open |
| EQ-02 | High | Eligible-cost basis counts unrelated completed work orders | Open |
| EQ-01 | Medium | Two lag authorities: paid lag is band minimum, midpoint helper is dead | Open |
| EQ-04 | Medium | `allocateExtendedPrograms` has no live caller | Open |
| EQ-06 | Medium | Conservation gate checks only `crp_planting` | Open |
| EQ-07 | Medium | Preapproval practice is an unbounded caller label | Open |
| EQ-05 | Low | `fieldInfrastructureServiceFactor` has no EQIP caller | Open |
| EQ-08 | Low | Advertised "recorded practice cost" basis has no writer | Open |
| EQ-09 | Low | Stacking conflict is farm-wide, not acreage/practice-year bound | Open (caveat) |

Resolved/confirmed items from the post-remediation notes are listed in [findings-and-fixes.md#Resolved-since-prior-audit](findings-and-fixes.md#resolved-since-prior-audit).

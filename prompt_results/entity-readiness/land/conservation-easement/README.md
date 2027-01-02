# Conservation easement — individual-entity audit

Audit of the FarmBench **conservation easement land enterprise** (`conservation_easement`) against the prompt `prompts/plan-prompt/land-10-conservation-easement.md`. Re-derived from the current tree on **2026-12-29**. Prior report contents in this folder were overwritten; `prior/` and `probes/` were not present and were not touched.

## Verdict

**Fully functional** — every finding raised by the 2026-12-29 source audit (CE-01 … CE-11) is now implemented and verified by a test or a fixed-seed public-dispatcher probe run in this tree. Nothing is left as a follow-up.

- **Technical support:** **Functional.** The published enterprise row, the enrollment/termination/duty/status tools, the unique-id state mutation, the Night duty sweep, the status observation, the ledger posting, the state invariants, the partial-acre cropping gate and the distinct duplicate refusals are all wired and reachable; every refusal names the tool that resolves it.
- **Economic result:** **Evidenced at runtime.** The fixed-seed probe (`probes/probe-conservation-easement.seed.ts`, seed `audit-ce-20261229`) returns deterministic cash/ledger/NAV deltas, an enroll→exit cycle that returns the unearned rent instead of minting 80% of it, and a read-only `opportunityCost` comparator on `get_land_enterprise_status` (easement rent 6,500 c/ac vs best annual-crop gross margin `corn` 82,940 c/ac → `below_best_crop_margin`, i.e. the easement is a low-return, low-effort option rather than a profitable crop substitute).

### Post-implementation state (2027-01-01)

| Finding | Pre-fix | Now |
|---|---|---|
| CE-01 Critical | enroll→terminate minted 80% | early exit recovers the unearned share (`earlyExitClawbackCents`) |
| CE-02 High | NAV double count | closed; NAV delta == cash delta |
| CE-03 Medium | `paymentDueDay` dead | resolved as **enrollment-time authority**, published as `paymentDueDayAdvisory: true` + `paymentAuthority: 'enrollment'` on every band and enrollment |
| CE-04 High | enrollment accepted a standing crop; harvest ungated | `FIELD_CROP_IN_PROGRESS` refusal + harvest `enterpriseUse` gate |
| CE-05 Medium | economics not evidenced | `opportunityCost` on the status view + fixed-seed dispatcher probe |
| CE-06 High | partial enrollment unenforced | plant/harvest fan-out receives `croppingAcresField`; agronomy scales by `croppingFractionForField` |
| CE-07 Medium | generic `PRECONDITION_FAILED` + `create_lease` hint | `DUPLICATE_ENROLLMENT` / `FIELD_ALREADY_ENROLLED` / `FIELD_CROP_IN_PROGRESS` with per-code hints |
| CE-08 Low | no required/enum schema | required clauses + `kind` enum + `acres` exclusiveMinimum in the tool schema |
| CE-09 Low | day-365 duty escaped breach | duties evaluated before the expiry sweep |
| CE-10 Low | breach + exit clawbacks stacked | `clawedBackCents` persisted; exit nets out what was already debited |
| CE-11 Low | NAV bucket mislabelled receivable | bucket now counts only unpaid contracted rent (zero under enrollment authority) |

### Original audit verdict (2026-12-29, source only — preserved)

**Partially functional** (source audit only; runtime not re-probed).

- **Technical support:** **Functional with named gaps.** The published enterprise row, the enrollment/termination/duty/status tools, the unique-id state mutation, the Night duty sweep, the status observation, the ledger posting and the state invariants are all wired and reachable in current source. Two reachability gaps remain: partial-acre enrollment is not enforced by live planting/harvest paths (CE-06), and duplicate enrollment collapses to a generic `PRECONDITION_FAILED` with a misleading `create_lease` hint (CE-07).
- **Economic result:** **Not evidenced at runtime; source arithmetic shows a critical leak.** Because the payment is prorated and paid at enrollment while early exit only claws back 20% of the *paid* amount, an enroll→terminate cycle on day 1 nets 80% of the annual payment per field-year while returning the field to cropping and avoiding the stewardship duty (CE-01). No fixed-seed public-dispatcher probe was authorized or executed, so no runtime success or profitability claim is made.

### Audit scenario record

| Field | Value |
|---|---|
| Fixed seed | `audit-ce-20261229` (recorded; no dispatcher run executed) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `buildStartingState(loadCatalogBundle())` default opening: field `F-001`, 40 acres, two 20-acre zones, leased start |
| Horizon | One 365-day year (4 phases/day), plus a year-boundary roll into `yearIndex + 1` for repeatability |
| Runtime probe | **Not run** on 2026-12-29 (no operator authorization; all claims were `source-verified` or `committed-artifact`). **Run on 2027-01-01** — see [verification.md](verification.md) §7 and `probes/probe-conservation-easement.seed.output.jsonl` |

## Stage results

| # | Stage | Verdict | Primary finding |
|---|---|---|---|
| 1 | Catalog identity | Pass (exposed; schema incomplete) | CE-08 |
| 2 | Acres removed | Partial — full enrollment only | CE-06, CE-04 |
| 3 | Enrollment | Partial — executes, duplicate not specific | CE-07, CE-04 |
| 4 | Payment | Partial — posts once, not on published day | CE-03 |
| 5 | Exit and clawback | Partial — real but economically leaky | CE-01, CE-09, CE-10 |

> Post-implementation (2027-01-01): all five stages now pass. Stage 1 — complete schema with required clauses and a `kind` enum. Stage 2 — full and partial enrollment both gate planting and harvest, and a standing crop cannot be enrolled. Stage 3 — duplicate, same-year-cycle, in-use and standing-crop refusals are distinct codes with resolving hints. Stage 4 — payment posts once under a keyed idempotent entry on the published enrollment authority, counted once in NAV, with an `opportunityCost` comparator. Stage 5 — early exit returns the unearned rent (never a net payout), duty breaches are consequential, day-365 duties breach, and breach + exit clawbacks do not stack.

## Report contents

- [verification.md](verification.md) — scope, method, evidence classes, coverage matrix, re-audit of the prompt's post-remediation notes
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings (CE-01 … CE-10) with exact fixes and positive/negative regression scenarios
- [stage-1-catalog-identity.md](stage-1-catalog-identity.md)
- [stage-2-acres-removed.md](stage-2-acres-removed.md)
- [stage-3-enrollment.md](stage-3-enrollment.md)
- [stage-4-payment.md](stage-4-payment.md)
- [stage-5-exit-and-clawback.md](stage-5-exit-and-clawback.md)

## Evidence classes used

- **source-verified** — read directly from the current `src/` tree on 2026-12-29.
- **committed-artifact** — existing tests/docs in the repository; dated evidence, not proof of today's runtime.
- **runtime-probed** — none.
- **historical** — prior audit wording only, never used to establish current status.

## Method notes

- No `bun test`, full check chain, or live model provider was run.
- No `src/`, tests, catalogs, configuration or `lat.md/` files were modified.
- Armed-read reads: `lat.md/land-water.md`, `lat.md/enterprise-economics.md#Ancillary income`, `lat.md/environmental-systems.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `README.md`, `CHANGELOG.md`, then current `src/` symbols starting at `TOOL_REGISTRY`.

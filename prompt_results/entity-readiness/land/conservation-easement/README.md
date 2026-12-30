# Conservation easement — individual-entity audit

Audit of the FarmBench **conservation easement land enterprise** (`conservation_easement`) against the prompt `prompts/plan-prompt/land-10-conservation-easement.md`. Re-derived from the current tree on **2026-12-29**. Prior report contents in this folder were overwritten; `prior/` and `probes/` were not present and were not touched.

## Verdict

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
| Runtime probe | **Not run** — no operator authorization; all claims are `source-verified` or `committed-artifact` |

## Stage results

| # | Stage | Verdict | Primary finding |
|---|---|---|---|
| 1 | Catalog identity | Pass (exposed; schema incomplete) | CE-08 |
| 2 | Acres removed | Partial — full enrollment only | CE-06, CE-04 |
| 3 | Enrollment | Partial — executes, duplicate not specific | CE-07, CE-04 |
| 4 | Payment | Partial — posts once, not on published day | CE-03 |
| 5 | Exit and clawback | Partial — real but economically leaky | CE-01, CE-09, CE-10 |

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

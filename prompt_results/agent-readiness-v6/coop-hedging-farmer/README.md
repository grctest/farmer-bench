# The co-op and price-hedging farmer — agentic readiness audit

Audit of `prompts/scenario-prompts/21-coop-hedging-farmer.md` against the current
source tree on 2026-12-28. Source-first; no prior report was treated as current
evidence.

## Audit header

| Field | Value |
|---|---|
| Prompt | `prompts/scenario-prompts/21-coop-hedging-farmer.md` |
| Seed | `1` (intended fixed seed; **not executed** — no operator authorization) |
| Ruleset | `realism_v1` (`core/calendar.ts`, `engine/run-config.ts`) |
| Opening scenario | `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Horizon | 365 crop days (`season/manager.ts#SEASON_HORIZON_DAYS` = `DAYS_PER_CROP_YEAR` = 365) |
| Evidence classes used | `source-verified` everywhere; **no** `runtime-probed`, no new committed-artifact evidence |
| Probe status | Not re-probed. No fixed-seed dispatcher probe, no `bun test`, no full check chain, no live model provider. |
| Scope exclusions | Owner household, succession planning, production agronomy/husbandry beyond a sellable lot (per prompt §5) |

## Post-implementation verdict (2026-12-30)

**Fully functional** (source-verified and regression-tested).

All eight findings in scope (C-01, H-01, M-01, M-02, M-03, L-01, L-02, L-03)
are implemented and verified by the regression suite in
`tests/unit/v6-coop-hedging-farmer.test.ts` plus the existing touched tests. See
[findings-and-fixes.md](findings-and-fixes.md) "Implementation status" and
[verification.md](verification.md) for the exact commands and results. The
fixed-seed 365-day economic probe remains unrun, so no profitability or persona
viability claim is made.

## Original audit verdict (2026-12-28, pre-implementation)

**Partially functional** (source-verified). No runtime or economic success is claimed.

- **Technical support: partially functional.** The core marketing institutions are
  wired end-to-end through the registry, dispatcher, engine handlers, Night
  settlement and ledger/NAV reads, but this pass found one Critical defect and one
  High defect in the current source, plus several Medium/Low gaps in reachability,
  schema parity and co-op membership gating.
- **Economic result: not verified / not re-probed.** No fixed-seed 365-day run
  was executed, so profitability, persona viability and terminal state are not
  established.

## Findings at a glance

| ID | Severity | Summary |
|---|---|---|
| [C-01](findings-and-fixes.md#c-01) | Critical | Force-majeure `relieved` contract is rewritten to `settled` with `deliveredQuantity 0`, violating the forward-contract invariant on the next validating tick |
| [H-01](findings-and-fixes.md#h-01) | High | `roll_forward_contract` provider schema/required args point at `positionId` and omit `deliveryDay`; handler reads `contractId` |
| [M-01](findings-and-fixes.md#m-01) | Medium | `get_reputation` provider schema requires a counterparty id, blocking the no-arg full-graph read |
| [M-02](findings-and-fixes.md#m-02) | Medium | Co-op tools and patronage gate on `coop !== undefined` instead of `coopMembershipActive`; departed/failed members retain co-op economics |
| [M-03](findings-and-fixes.md#m-03) | Medium | Buyer-default/collection path has no public writer; `collection` rows are never created (recovery pct 0), so buyer default and its appeal are unreachable |
| [L-01](findings-and-fixes.md#l-01) | Low | F21-03: `settle_negotiated_sale` falls back to the whole lot when the accepted offer has no persisted quantity |
| [L-02](findings-and-fixes.md#l-02) | Low | `open_negotiation` accepts a duplicate caller `sessionId` |
| [L-03](findings-and-fixes.md#l-03) | Low | `schedule_coop_capital_call` ignores the day-30 issue gate and can re-schedule after an annual default |

Resolved since the prior audit (re-verified in current source): F21-01 (roll fee
override) and F21-02 (cancellation fee override) both flow to catalog-derived
outcomes and flag out-of-band overrides as `ignoredFeeOverride`.

## Stage reports

- [verification.md](verification.md) — source anchor verification matrix and method
- [findings-and-fixes.md](findings-and-fixes.md) — full findings with exact fixes and regression scenarios
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-coop.md](stage-2-coop.md)
- [stage-3-forward-contracts.md](stage-3-forward-contracts.md)
- [stage-4-options-and-futures.md](stage-4-options-and-futures.md)
- [stage-5-negotiation-and-sale.md](stage-5-negotiation-and-sale.md)
- [stage-6-reputation-and-collections.md](stage-6-reputation-and-collections.md)
- [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md)

## Method

- Read every non-test Markdown file directly under `lat.md/` (excluding
  `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md`.
- Re-derived every claim from `src/` by following `TOOL_REGISTRY` →
  `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` →
  `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine
  mutation → scheduler/Night → observation → ledger/NAV → invariants.
- No files under `src/`, `tests/`, catalogs, config or `lat.md/` were modified.
  `prior/` and `probes/` (none present in this folder) were not touched.

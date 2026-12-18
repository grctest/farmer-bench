# Audit index — The variety-selection farmer (agent-readiness-v6)

Source-verified audit of FarmBench under the narrow **seed-variety matcher** persona. The
question is whether ranking varieties against field stress and market destination and
planting matched genetics works end-to-end through the **public tool surface** over a
365-day season — not whether the whole farm life works.

## Audit parameters (recorded before evidence collection)

| Parameter | Value | Evidence class |
|---|---|---|
| Fixed seed used for evidence | **None executed.** No dispatcher probe or model provider was run. Prompt suggestion `--seed 1` was **not** executed. | source-verified (decision) |
| Ruleset id | `realism_v1` (canonical `resolveRunConfig` default) — `src/farmbench/engine/run-config.ts#resolveRunConfig` L233 | source-verified |
| Horizon | 365 days / 4 phases / 1,460 ticks — `src/farmbench/core/calendar.ts`, `DAYS_PER_CROP_YEAR` | source-verified |
| Opening scenario/state | Canonical `buildOpening*` scenario (`scenario.ts`), standard farm; no runtime state was loaded | source-verified (static) |
| Active domains at opening | `observe`, `field_work`, `inputs`, `markets`, `finance`, `machinery` (crops path live); `livestock` mutations herd-gated and not used by this persona | source-verified |
| Dispatcher probe | **Skipped** per operator constraint. Runtime behavior **not re-probed**. | source-verified (decision) |
| Tests | **Not run** (`bun test` / check chain forbidden by operator). | source-verified (decision) |
| Prior report | No file existed at this path (`findings-and-fixes.md` absent). Prompt's "Current implementation notes" used as historical lead only. | historical |

Labels used throughout: **source-verified** (derived from current code), **committed-artifact**
(dated doc/manifest), **runtime-probed** (none in this audit), **historical** (prompt notes / prior
claims). Source arithmetic may prove a defect or impossibility but never runtime success.

## Overall verdict

**Partially functional.**

- **Technical support:** the variety loop is largely wired end-to-end — read ranking and
  market offers, order a variety-encoded seed SKU with deposit/refuge gates, plant with
  auto-bound resources and a queue fallback, persist variety identity into the stand, and
  settle seed cost once through inventory. Two defects remain: the ranking cannot consume
  market destination or a field at the engine layer or persist a decision (VS-01), and the
  variety premium/discount is silently lost for 1-cent-per-unit seed SKUs (VS-03). A third
  advertised lever — late-season variety sell-out — is unreachable (VS-04).
- **Economic viability:** **not verifiable** from source alone. The source shows a positive
  *structural* edge (up to +6% yield potential from full-season corn at retained base price
  once VS-03 is fixed), but no 365-day fixed-seed run was executed, so no profitability claim
  is made. Generic reference profitability and seed-1 results are explicitly not relied on.

## Findings by severity

| Severity | Count | IDs |
|---|---:|---|
| Critical | 0 | — |
| High | 1 | VS-03 |
| Medium | 2 | VS-01, VS-04 |
| Low | 1 | VS-06 |

Total: **4 open findings**. VS-02 is **resolved** (see findings-and-fixes.md).

## Documents

1. [stage-01-orientation.md](stage-01-orientation.md) — field status, variety ranking read, market offers read.
2. [stage-02-ranking.md](stage-02-ranking.md) — `rankVarieties`/`rankVarietiesCanonical` tradeoffs.
3. [stage-03-ordering.md](stage-03-ordering.md) — `order_input`, deposit, refuge, shocks, delivery, cancellation.
4. [stage-04-planting.md](stage-04-planting.md) — `plant_field`, work-order binding, seed debit, stand creation.
5. [stage-05-stewardship.md](stage-05-stewardship.md) — refuge, cleanout, seed-SKU, saved-trait gates.
6. [stage-06-soil-interaction.md](stage-06-soil-interaction.md) — class ceiling, compaction, lime, stone into yield.
7. [stage-07-profit.md](stage-07-profit.md) — premium, deposit, establishment, yield, grade, settlement, repeat/year boundary.
8. [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, regression scenarios, resolved-since-prior-audit.
9. [verification.md](verification.md) — what was verified, how, and what remains unverified.

## Scope guardrails observed

Farmer home life, succession, planting *timing* as such, fertility, irrigation and marketing
strategy were not audited except where a variety decision directly changes them. This is a
source-only audit: no source, test, catalog, configuration or `lat.md/` file was modified.

# Cherry orchard block (`cherry`) — FarmBench individual-entity audit

Audit of the `cherry` perennial block (Cherry orchard, 1000 chill hours, dormant
window 355–65 wrap, thinning window 105–165, bearing age 5 years,
2,000,000¢/acre establishment, 10,000 lb/acre at 90¢/lb) against
`prompts/plan-prompt/perennial-04-cherry-orchard.md`.

Audit date: 2026-12-29. Working tree re-derived source-first; prior reports were
read as leads only and not as evidence of current status.

## Overall verdict

**Functional — every audited finding implemented and verified (2026-01-02)**

The audit-time gaps recorded below (CH-02..CH-15) have all been implemented at
the root cause and covered by targeted regressions in
`tests/unit/entity-readiness/perennial-cherry-orchard.test.ts`; see
"Implementation status" in [findings-and-fixes.md](findings-and-fixes.md).
The original audit evidence is kept intact below for provenance. The one
remaining caveat is by design: CH-01 (five-year bearing gate, no
single-365-day monetization).

### Original audit verdict (2026-12-29, retained as evidence)

- **Technical support:** the cherry block is exposed once and the core
  mechanics exist in source: catalogue exclusion, establishment with a
  NAV-bearing `PERENNIAL-<fieldId>` structure, training-system cost/yield
  factors, windowed and annual prune/thin work, the strict five-year bearing
  gate, the layered `perennialBlockFactor`, grade-based harvest into a
  `FRUIT-<fieldId>-<year>` lot, a single book-value sale outlet with lien and
  refusal gates, removal with a single salvage credit, honest horizon
  disclosure, and actionable prune/thin alerts. Remaining source-verified gaps
  are: the block is unaffordable on the shipped opening (CH-02), thinning has
  no consequence when omitted (CH-03), disease pressure has no live writer
  (CH-04), `chillHours` is unconsumed (CH-05), the block structure is worn
  monthly rather than carried undepreciated (CH-06), plus several Low
  schema/helper/occupancy/invariant drifts.
- **Economic result:** **not viable inside a single 365-day scored run** — and
  this is honest, not a bug. `bearingAgeYears = 5` and
  `age = yearIndex − establishedYearIndex + 1`, so the first possible harvest is
  crop year index 4 (day 1,461+); the block is a multi-year capital/NAV play.
  On the shipped opening (one 40-acre field, 10,000,000¢ cash + 5,000,000¢
  operating line) a cherry block costs 80,000,000¢ (73,600,000¢ with
  `spur_pruned`), so it is unreachable without multi-year capital accumulation
  or a different opening. One seed would not establish profitability in any
  case.
- **Runtime status:** not re-probed — no fixed-seed dispatcher probe was run or
  operator-authorized. Every claim below is `source-verified` unless marked
  `committed-artifact` or `historical`.

## Run identity selected (declared, not executed)

| Item | Value |
|---|---|
| Seed | `1` |
| Ruleset | `realism_v1` (sole resolved ruleset) |
| Opening scenario | default standard opening: field `F-001` 40 ac, cash 10,000,000¢, operating line 5,000,000¢ |
| Horizon | 365 crop-year days (1 crop year); multi-year bearing claims derived for 1,825 days |
| Observability | `full` |
| Subject | one `cherry` block established with `open_center` on `F-001`, then pruned, thinned, aged, harvested, sold and removed |

## Evidence summary

| Gate | Result |
|---|---|
| Exposed (one entry, phase/domain, schema) | 9 of 9 tools registered once; 2 have under-required generated schemas (CH-08) |
| Reachable (opening capital, prerequisites) | **blocked at shipped opening by cash** (CH-02); no `available` predicate needed |
| Executed (handler → engine → ledger) | synchronous, single-posting, pure-rollback handlers; no scheduler work order |
| Effective (factor → harvest → grade → value) | present; disease/chill terms inert (CH-04/CH-05) |
| Observable/recoverable | block view, alerts, status and profiles live; minor next-window drift (CH-14) |
| Settled/durable | ledger, NAV structure, invariants present; NAV is condition-worn (CH-06) |
| Repeatable/economical | bearing gate prevents a single-season sale (CH-01 caveat); no cherry monetization within 365 days |

## Findings at a glance

| ID | Severity | Title |
|---|---|---|
| CH-01 | Caveat (by design) | Five-year bearing gate keeps cherry out of any single 365-day sale |
| CH-02 | High | Cherry block is unaffordable on the shipped opening |
| CH-03 | Medium | Skipping thinning is consequence-free (load starts at target 68) |
| CH-04 | Medium | Disease pressure has no live writer; disease factor/alert inert |
| CH-05 | Medium | `chillHours` is published but never consumed |
| CH-06 | Medium | Block structure NAV is condition-worn, not undepreciated; `netBookValueCents` mislabels the basis |
| CH-07 | Low | Establishment occupancy guard omits an active intercrop; intercrop omits the block |
| CH-08 | Low | `sell_perennial_fruit` / `record_block_yield` schema parity gaps |
| CH-09 | Low | Advisory yield observations can evict a real harvest record |
| CH-10 | Low | A later milder frost overwrites persisted winter injury downward |
| CH-11 | Low | `recordBlockSkippedYear` has no live caller |
| CH-12 | Low | Perennial-block invariant under-validates history and injury |
| CH-13 | Low | Status/payback realizable value ignores the training-system yield factor |
| CH-14 | Low | `nextWindowOpen` returns a stale next opening inside an open window; block frost harvest gate has no override path |
| CH-15 | Low | Refused-lot disposal does not consult the lien guard |

## Report contents

- [verification.md](verification.md) — method, evidence classes, anchor/symbol check
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and positive/negative regressions
- [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md)
- [stage-02-establishment-block-creation.md](stage-02-establishment-block-creation.md)
- [stage-03-training-system-crop-load.md](stage-03-training-system-crop-load.md)
- [stage-04-dormant-pruning-annual-work.md](stage-04-dormant-pruning-annual-work.md)
- [stage-05-multi-year-maturation-bearing-gate.md](stage-05-multi-year-maturation-bearing-gate.md)
- [stage-06-yield-factor-mechanics.md](stage-06-yield-factor-mechanics.md)
- [stage-07-harvest-and-grade.md](stage-07-harvest-and-grade.md)
- [stage-08-sale-and-outlet-gates.md](stage-08-sale-and-outlet-gates.md)
- [stage-09-nav-value-removal.md](stage-09-nav-value-removal.md)
- [stage-10-alerts-and-observation.md](stage-10-alerts-and-observation.md)
- [stage-11-failure-modes-and-recovery.md](stage-11-failure-modes-and-recovery.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

## Method summary

- Design intent read from the non-test `lat.md/` docs (crops, land-water,
  crop-operations, marketing-channels, events-markets, finance, scoring,
  invariants, tool-catalog, tool-domains, tool-plumbing, tools), root
  `README.md` and `CHANGELOG.md`.
- Source-first trace: `TOOL_REGISTRY` → `providerVisibleTools` →
  `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
  `invokeTool` → handler → engine mutation → ledger/scoring → observation/alerts
  → `assertStateInvariants`.
- No test run, no full check chain, no live model provider, no source edits.

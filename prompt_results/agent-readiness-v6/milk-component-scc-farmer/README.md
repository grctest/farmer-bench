# Prompt: The milk-component and SCC farmer

Post-remediation report for `prompts/scenario-prompts/71-milk-component-scc-farmer.md`.
Original audit re-derived the strategy from source on 2026-12-29; every open
finding was then implemented and regression-tested on 2026-12-31. Scope: one narrow
strategy — a milk-quality specialist whose edge is fat/protein components,
somatic-cell-count (SCC) gates and cold-chain discipline.

## Overall verdict

**Fully functional** (source-verified and regression-tested). The component /
SCC / cold-chain loop is exposed, reachable, executed and effective on the public
surface, and every quality gate, capacity seam and parity defect in the audit has
been closed.

- **Technical support:** fully functional. `get_herd_status`, `manage_dairy`,
  `milk_test`, `manage_livestock action=collect`, `sell_product` and the alternate
  outlets (`donate` / neighbour trade) all share one SCC ladder, one hottest-tank
  temperature authority and one cooler-capacity readout. The tank-occupancy
  invariant bounds bulk-tank litres, the Night clamp posts real overflow losses,
  `milk_test` carries a livestock prerequisite, and dead/unwritten seams were
  removed or wired.
- **Economic result:** source-verified per-unit arithmetic only. No fixed-seed
  365-day dispatcher probe was run (the prompt makes it optional and subject to
  explicit operator authorization), so season-level profitability is not claimed.
- **Runtime behaviour:** regression-tested through the real tool handlers and
  engine tick in `tests/unit/agent-readiness-v6-milk-component-scc-farmer.test.ts`
  (20 pass, 0 fail) plus adjacent milk/dairy suites; no 365-day live-dispatcher
  season probe was run.

## Run parameters recorded for every claim

| Parameter | Value | Evidence |
|---|---|---|
| Seed | none for a 365-day probe; regression suite seeds `milk-scc-acceptance` | test |
| Ruleset | `realism_v1` (fixed by `resolveRunConfig`; `--ruleset` not exposed) | source-verified |
| Livestock detail | default `individual` (`resolveLivestockDetail`) | source-verified |
| Opening scenario | canonical `buildStartingState`: `field F-001` (40 ac), `layer H-001` (60 head), cash `10,000,000c`, operating line `5,000,000c`, **no dairy herd** | source-verified |
| Horizon | 365 days, 4 phases/day (`M/A/E/N`) | prompt + source-verified |
| Competitor/market config | standard difficulty, full observability | source-verified |

Evidence classes used: **source-verified** (current tree, 2026-12-31),
**test-verified** (regression suite on current tree), **historical** (original
2026-12-29 audit snapshot below).

## Evidence summary (current state)

| Check | Result |
|---|---|
| Open findings implemented | 13/13 (MC-03..MC-15; MC-01/MC-02 re-verified resolved) |
| Regression suite | `tests/unit/agent-readiness-v6-milk-component-scc-farmer.test.ts` — 20 pass, 0 fail |
| Source symbol anchors | 57 checked in the original audit; all resolve |
| Runtime 365-day probe | 0 (not authorized / optional) |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-orientation.md](01-orientation.md)
- [02-lactation.md](02-lactation.md)
- [03-components.md](03-components.md)
- [04-scc.md](04-scc.md)
- [05-cold-chain.md](05-cold-chain.md)
- [06-sale.md](06-sale.md)
- [07-profit.md](07-profit.md)

---

## Pre-remediation audit snapshot (2026-12-29, preserved)

The text below is the original audit verdict and evidence summary from before
remediation. It is retained for provenance; the current state is the verdict above.

### Original overall verdict

**Partially functional** (source-verified). Several stages work end to end on the
public surface, but multiple quality-gate, parity and capacity defects remain and
runtime behaviour was not re-probed.

- **Technical support:** partially functional. The component/SCC/cold-chain loop is
  exposed, reachable, executed and mostly effective from source (`get_herd_status`,
  `manage_dairy`, `milk_test`, `manage_livestock action=collect`, `sell_product`),
  with owned engine mutations (`dairy-operations.ts`, `herd-health-programme.ts`,
  `livestock-tick.ts`). Open defects: SCC ceiling split (MC-05), alternate-outlet
  parity (MC-06), multi-herd temperature authority split (MC-03), soft tank-capacity
  gate (MC-04), and several Low drift items.
- **Economic result:** **not verifiable**. No fixed-seed, milk-specialist 365-day
  dispatcher probe was run. Source arithmetic can price one unit but cannot prove
  that a 365-day season pays back or that the dispatcher paths succeed.
- **Runtime behaviour:** **not re-probed** (no fixed-seed dispatcher probe was run;
  the prompt makes it optional and subject to explicit operator authorization).

### Original evidence summary (2026-12-29)

| Check | Result |
|---|---|
| Source symbol anchors (prompt §4 + current notes + cited helpers) | 57 checked, 0 missing |
| Cited `lat.md` files | 15 checked, 0 unresolved |
| Zero-occurrence (caller-less) export anchors | 1 (`lactationCurveFraction`) |
| Runtime probes | 0 (not authorized) |
| Findings | 13 open (2 High, 4 Medium, 7 Low); 2 historical items resolved/not reproducible |

### Original method

- Worked source-first from `lat.md/`, `README.md` and `CHANGELOG.md`, then traced
  `TOOL_REGISTRY` → `availableToolsForState` → `exportToolSchemas` →
  `validateToolArgs` → `normalizeToolArgKeys` → `invokeTool` → handler → engine
  mutation → Night tick → observation → ledger/scoring → invariants.
- Every material claim is labelled `source-verified`, `committed-artifact`,
  `runtime-probed`, or `historical`.
- Post-remediation notes (MC-01, MC-02) were re-checked against the current tree and
  are recorded in [findings-and-fixes.md](findings-and-fixes.md); they are not
  re-reported as open.
- Untouched: `src/`, `tests/`, catalogs, config, `lat.md/`, and any `prior/` or
  `probes/` folders.


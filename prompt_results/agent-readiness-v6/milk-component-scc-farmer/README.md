# Prompt: The milk-component and SCC farmer

Static audit report for `prompts/scenario-prompts/71-milk-component-scc-farmer.md`,
re-derived from current source on 2026-12-29. Scope: one narrow strategy — a
milk-quality specialist whose edge is fat/protein components, somatic-cell-count
(SCC) gates and cold-chain discipline.

## Overall verdict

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

## Run parameters recorded for every claim

| Parameter | Value | Evidence |
|---|---|---|
| Seed | none (no probe run); probe convention `--seed 1` | prompt |
| Ruleset | `realism_v1` (fixed by `resolveRunConfig`; `--ruleset` not exposed) | source-verified |
| Livestock detail | default `individual` (`resolveLivestockDetail`) | source-verified |
| Opening scenario | canonical `buildStartingState`: `field F-001` (40 ac), `layer H-001` (60 head), cash `10,000,000c`, operating line `5,000,000c`, **no dairy herd** | source-verified |
| Horizon | 365 days, 4 phases/day (`M/A/E/N`) | prompt + source-verified |
| Competitor/market config | standard difficulty, full observability | source-verified |

Evidence classes used: **source-verified** (current tree, 2026-12-29),
**committed-artifact** (none relied on), **historical** (prior finding ids /
MC-01..02 notes), **runtime-probed** (none). No claim in this report is
`runtime-probed`.

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors (prompt §4 + current notes + cited helpers) | 57 checked, 0 missing |
| Cited `lat.md` files | 15 checked, 0 unresolved |
| Zero-occurrence (caller-less) export anchors | 1 (`lactationCurveFraction`) |
| Runtime probes | 0 (not authorized) |
| Findings | 13 open (2 High, 4 Medium, 7 Low); 2 historical items resolved/not reproducible |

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

## Method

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

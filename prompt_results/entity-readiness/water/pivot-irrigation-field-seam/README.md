# Pivot × water-right × field seam (FarmBench individual-entity audit)

Audit of `prompts/plan-prompt/water-07-pivot-irrigation-field-seam.md`, re-derived from the
current tree on 2026-12-29. Work is source-first: every material claim below is
**source-verified**, no `runtime-probed` claim is made, and no committed artifact was used as
proof of current behaviour.

## Verdict

**Functional (updated 2026-01-02).** All sixteen findings (SEAM-01..SEAM-16) are implemented
and verified; see the "Implementation status" section of
[findings-and-fixes.md](findings-and-fixes.md) and the command log in
[verification.md](verification.md). The original audit verdict is kept below for traceability.

**Original audit verdict (2026-12-29): Partially functional.**

- **Technical support:** the four engine authorities exist and are live —
  `checkIrrigationFeasibility`, `applyIrrigateCompletion`, `settleVariableIrrigation` and
  `servicePivot`. The public surface is single-entry and schema-admitted. The gates, the
  read-only budget view, the per-zone settlement and the water-right NAV bucket are all
  source-verified. But the assembled seam is **not** functional on the default opening field:
  zoned irrigation never reaches `applyIrrigateCompletion` (**SEAM-04, Critical**), uniformity
  is self-reported for free through `inspect_pivot` (**SEAM-05, High**), the per-zone settled
  mm has no engine consumer (**SEAM-06, Medium**), and the SF-01 failed-pass recovery helper
  has no public caller (**SEAM-07, Low**).
- **Economic result:** not established and not verifiable in this pass. No fixed-seed 365-day
  dispatcher run was executed, so no profitability or terminal-state claim is made. The
  source-verified economics are that the priced pivot service (6,000 c) and the irrigation
  electricity tariff are both bypassable, and that the right purchase is the only binding
  water cost (a 40-acre field's 10 mm pass settles at ~33.2 c/ML of energy).

## Fixed probe configuration (recorded, not executed)

| Field | Value |
|---|---|
| Seed | `audit-pivot-seam-01` (no runtime probe run this pass) |
| Ruleset | `realism_v1` (`run-config.ts#rulesetId`), difficulty `standard` |
| Opening scenario | `standard` (`configId: 'standard'`), single 40-acre `home_place_40` field `F-001` with two strip zones (`buildStartingState`) |
| Horizon | 365 days / 1 crop year (1,460 ticks) |

Any future public-dispatcher probe must use the above fixed values and is only valid with
explicit operator authorization.

## Evidence classes used

- `source-verified` — read directly from the current `src/` and `lat.md/` tree in this pass.
- `committed-artifact` — not used to establish current status.
- `runtime-probed` — none (no dispatcher probe was authorized or executed).
- `historical` — prior sibling reports are cited only as cross-references, never as proof.

## Report contents

- [verification.md](verification.md) — audit checks, symbol/driver trace, evidence counts.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and
  positive/negative regression scenarios.
- [stage-1-machine-authority.md](stage-1-machine-authority.md)
- [stage-2-feasibility-gates.md](stage-2-feasibility-gates.md)
- [stage-3-view-versus-writer.md](stage-3-view-versus-writer.md)
- [stage-4-zone-settlement.md](stage-4-zone-settlement.md)
- [stage-5-recovery-and-nav.md](stage-5-recovery-and-nav.md)

## Headline stage results

| Stage | Status | Controlling finding |
|---|---|---|
| 1. Machine authority | Partial | SEAM-05 (free uniformity via `inspect_pivot`), SEAM-11 |
| 2. Feasibility gates | Partial | SEAM-01, SEAM-12, SEAM-15 |
| 3. View versus writer | Partial | SEAM-04 (second irrigation writer) |
| 4. Zone settlement | Not executed in the default scenario | SEAM-04, SEAM-06, SEAM-02 |
| 5. Recovery and NAV | Partial | SEAM-03, SEAM-07, SEAM-16 |

## Method

- Registry, schema and availability facts were read from
  `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY`, `providerVisibleTools`,
  `exportToolSchemas`, `availableToolsForState`) by static module introspection; no
  dispatcher call was made.
- Every named engine symbol was resolved to a definition and to its live caller(s) with
  `rg -w` over `src/`.
- Source-derived arithmetic was used only to prove impossibilities/invariants (e.g. default
  well flow), never to claim that a dispatcher path succeeds.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
  `lat.md/land-water.md`, `lat.md/precision-agronomy.md` and `lat.md/machinery-labor.md` were
  the implementation map; `plans/` and `deferred/` were not consulted.


# The label-compliant applicator farmer

Audit of `prompts/scenario-prompts/84-label-compliant-applicator-farmer.md` against the current tree, re-derived **2026-12-29** from source only.

## Implementation status (2026-12-31)

**Final verdict: Fully functional (source-verified and covered by targeted regression tests).** All 18 open findings (F-01..F-18) are implemented and verified; see the "Implementation status" section appended to [findings-and-fixes.md](findings-and-fixes.md) and the refreshed [verification.md](verification.md).

- **Technical support:** complete. The default zoned spray path now runs the shared settlement owner (REI, plant-back, drift complaints, stop-breach pricing, standing multiplier, balanced ledger, idempotency marker); rate/drift cuts follow the standard/strict label policy; PHI gates harvest booking in strict mode and prices sample grade at completion; plant-back restricts planting only; buffer authority is the minimum state distance; label table carries per-SKU REI and L/ac units; the public `spray_field` schema is hand-written (81 documented properties); invariants cover REI/plant-back/annual rate.
- **Economic result:** not re-probed in this remediation pass (no fixed-seed 365-day dispatcher run was executed); the settlement and ledger paths that feed cost/standing/grade are now live on the default zoned path and are covered by unit-level evidence.

---

## Pre-remediation snapshot (2026-12-29 audit)

> The sections below preserve the original audit evidence. Their status tables describe the pre-remediation tree; use the Implementation status section above and the appended findings table for current state.

## Evidence baseline (applies to every file in this folder)

| Field | Value |
|---|---|
| Evidence class | `source-verified` (static read of the current tree) |
| Seed | none — no fixed-seed public-dispatcher run was authorized or executed |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts:236`); difficulty default `standard`; default label policy `standard` |
| Opening scenario | canonical `createOpeningState` opening (seed 1 reference scenario); not executed in this pass |
| Horizon | 365 days / 1,460 ticks; four-phase M/A/E/N clock (`lat.md/validity-evidence.md#Baselines`) |

No runtime probe was performed. The generated schema surface was read with a pure, non-mutating module import of `exportToolSchemas`/`findTool`; that is a static boundary read, not a dispatcher run, and establishes no scheduler or economic behaviour.

## Overall verdict (pre-remediation snapshot)

**Partially functional** — the label gate is exposed, reachable and blocks/prices at spray booking, but the consequence chain is not live on the default zoned field: a zoned spray completion bypasses the sole settlement owner (`applySprayWorkOrderCore`) and therefore never stamps field REI, never files drift complaints, never prices stop-rule breaches, never adds the crop-protection ledger entry and never stamps plant-back/carryover. PHI is only enforced at harvest completion, and the buffer gate is dominated by a distant neighbour.

- **Technical support:** **partial**. Label table, read tools, zone/standard creation gates, activation parity and rejection codes exist in source; 1 Critical, 4 High, 4 Medium and 9 Low findings remain open (see `findings-and-fixes.md`).
- **Economic result:** **not re-probed**. Source establishes that label discipline changes cost, standing and grade only where the settlement path runs (unzoned and contractor paths); on the default zoned opening field most priced consequences are skipped. No fixed-seed 365-day run was exercised, so persona profitability is not claimed.

## Stage verdicts (pre-remediation snapshot, source-verified)

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Read tools exposed and reachable; PHI and REI are not fully disclosed as gates (PHI only after a spray, REI only on the field stamp) — partially functional |
| 2. Label table | [02-label-table.md](02-label-table.md) | Five catalog SKUs have coherent engine labels; REI hardcoded, crop scope only on one SKU — partially functional |
| 3. Gate checks | [03-gate-checks.md](03-gate-checks.md) | Pure checker + booking policy trace complete; public `spray_field` pre-blocks two documented “priced” cuts — partially functional |
| 4. Zone blocks | [04-zone-blocks.md](04-zone-blocks.md) | Creation/activation parity present, but zoned completion skips the settlement owner (F-01) — partially functional |
| 5. Rejection taxonomy | [05-rejection-taxonomy.md](05-rejection-taxonomy.md) | 5 default blocking reasons (not 4); 16 reasons mapped to blocked/priced/handler-blocked — functional in source with contract drift |
| 6. Consequences | [06-consequences.md](06-consequences.md) | Consequences wired only on the unzoned/contractor path; dead on default zoned field (F-01) — not functional on the default path |
| 7. Profit and repeatability | [07-profit-and-repeatability.md](07-profit-and-repeatability.md) | Rotation and horizon mechanics source-verified; persona economics not re-probed |

## Report contents

- [verification.md](verification.md) — anchor resolution, method, and evidence-class ledger
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios
- [01-orientation.md](01-orientation.md)
- [02-label-table.md](02-label-table.md)
- [03-gate-checks.md](03-gate-checks.md)
- [04-zone-blocks.md](04-zone-blocks.md)
- [05-rejection-taxonomy.md](05-rejection-taxonomy.md)
- [06-consequences.md](06-consequences.md)
- [07-profit-and-repeatability.md](07-profit-and-repeatability.md)

## Method

- Read `lat.md/` non-test docs, `README.md` and `CHANGELOG.md`; then worked source-first from `TOOL_REGISTRY`.
- Followed `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` / `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
- Grepped every named helper for live callers; prior audits were used only as leads (`L-01`, `L-02` re-derived from current source).
- Did not run `bun test`, the full check chain, or a live model provider. Did not modify source, tests, catalogs, configuration, or `lat.md/`.


# The processor counterparty — FarmBench entity-readiness audit

Audit of **`processor`** (processor counterparty, welfare/quality reputation counterparty) against
`prompts/plan-prompt/workers-20-processor.md`. Re-derived source-first from the current `src/` and
`lat.md/` tree on **2026-12-30**. No prior audit report was used to establish current status.

## Verdict

**Partially functional.**

- **Technical support: partially functional.** The processor catalog identity, the base
  `COUNTERPARTY.processor` reputation key, standing band/multipliers, the `send_to_processing`
  pricing/terms/slot/receivable loop, welfare-reputation writes, pickup-miss and ecosystem-clawback
  writers, Night receivable settlement, observation of `processor` standing, and the invariant hub
  are all live in current source. However, the catalog per-processor reputation key
  (`processor:prairie_processing`) is never seeded or written (PR-M1), two other processor outlets
  (`sell_product` with `channel: processor` and the undocumented
  `manage_livestock action: processor_delivery`) bypass processor standing, blacklist and the
  welfare-reputation write, `sell_product` credits the processor key for non-processor sales,
  processor standing is not volume-scaled (splitting deliveries farms trust), and the advertised
  standing `enablingTool` does not show reputation.
- **Economic result: not re-probed.** No fixed-seed dispatcher probe or 365-day run was executed
  (no operator authorization). Source-derived arithmetic shows bounded multipliers (`price` 0.95–1.05,
  `terms` 0.90–1.10) and a dated receivable that settles once at Night, but also a cheap standing
  ratchet and an outlet that ignores standing. Processor standing is deliberately not valued into
  NAV, so no processor-specific terminal economic result can be asserted.

## Fixed probe specification (not executed)

| Field | Value |
|---|---|
| Seed | `processor-audit-2026-12-30` |
| Ruleset | `realism_v1` (the only ruleset; `resolveRunConfig` forces it) |
| Opening scenario | `buildStartingState` standard opening (`configId: 'standard'`, 60-head `layer` herd `H-001`, shipped neighbours) |
| Horizon | 365 days / 1,460 ticks |
| Livestock detail | `individual` (default) |
| Runtime probe | **not performed** — no operator authorization |

## Evidence classes used

- `source-verified` — current source read and traced for this audit (every finding below).
- `committed-artifact` — existing test files / docs read but not executed.
- `runtime-probed` — **none** in this pass.
- `historical` — none used for current status.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-exposed.md](01-exposed.md) — Exposed gate + section-3 stage 1 (identity and catalog)
- [02-reachable.md](02-reachable.md) — Reachable gate + stage 2 (discovery and interaction)
- [03-executed.md](03-executed.md) — Executed gate + stage 2/3 (dispatch, handler, Night)
- [04-effective.md](04-effective.md) — Effective gate + stages 3, 4, 5 (standing, spatial, keys)
- [05-observable-recoverable.md](05-observable-recoverable.md) — Observable and recoverable gate + stages 6, 7
- [06-settled-durable.md](06-settled-durable.md) — Settled and durable gate + stage 8 accounting
- [07-repeatable-economical.md](07-repeatable-economical.md) — Repeatable and economical gate + stage 8

## Scope note

Only the `processor` counterparty as a market/reputation entity is in scope. Processor has no
spatial record (`distance_km`, `bearing`, `sensitive_crop`, `water_body`) in the catalog; those
flags belong to the neighbour catalog and were checked only to confirm the processor seam does not
require them. No housing, home life, or off-duty persona is expected and none is reported as a gap.

# The processor counterparty — FarmBench entity-readiness audit

Audit of **`processor`** (processor counterparty, welfare/quality reputation counterparty) against
`prompts/plan-prompt/workers-20-processor.md`. Re-derived source-first from the current `src/` and
`lat.md/` tree on **2026-12-30**. No prior audit report was used to establish current status.

## Verdict

**Functional (implemented; all findings fixed and regression-verified on 2026-01-02).**

Original audit status was "Partially functional". All seven findings (PR-H1, PR-M1, PR-M2, PR-M3,
PR-L1, PR-L2, PR-L3) are now IMPLEMENTED in `src/` and covered by
`tests/unit/entity-readiness/processor-counterparty.test.ts` (18 pass) plus
`tests/unit/partial-delivery-blacklist.test.ts` (9 pass). See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-01-02).

- **Technical support: functional.** The processor catalog identity, the per-processor reputation key
  (`processor:<id>` seeded for every catalog processor and resolved through the catalog
  `reputation_key`), and the shared standing authority now gate all three processor outlets
  (`send_to_processing`, `sell_product` channel `processor`, `manage_livestock action:
  processor_delivery`): blacklist/band refusals, price and terms multipliers, welfare-reputation
  writes, and slot booking. Non-processor sales no longer credit the processor key. Standing gain is
  volume-scaled and capped once per day; below-standard refusals dock once per day. Observation
  publishes `sales.processing.processorStanding` with `nextEnablingTool: 'get_reputation'`, a watch
  alert, and `get_processor_queue` reports the standing block. Optional `processorId` selects the
  second catalog processor (`county_lockup`).
- **Economic result: re-probed (targeted).** No 365-day full-horizon run was executed (shared-box /
  environment limits); a fixed-seed targeted probe was run (`probe-processor.ts`), confirming
  per-key standing moves, blacklist isolation per processor id, and `UNKNOWN_PROCESSOR` refusals.
  Bounded multipliers (`price` 0.95–1.05, `terms` 0.90–1.10) and the dated Night settlement remain
  unchanged; the standing ratchet and bypass outlet findings are closed. Processor standing is still
  deliberately not valued into NAV.

## Fixed probe specification (not executed)

| Field | Value |
|---|---|
| Seed | `processor-audit-2026-12-30` |
| Ruleset | `realism_v1` (the only ruleset; `resolveRunConfig` forces it) |
| Opening scenario | `buildStartingState` standard opening (`configId: 'standard'`, 60-head `layer` herd `H-001`, shipped neighbours) |
| Horizon | 365 days / 1,460 ticks |
| Livestock detail | `individual` (default) |
| Runtime probe | **targeted probe executed** (`probe-processor.ts`, 2026-01-02); no 365-day full run |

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

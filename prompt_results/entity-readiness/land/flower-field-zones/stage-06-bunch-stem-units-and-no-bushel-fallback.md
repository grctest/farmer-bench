# Stage 06 — Bunch/stem units and no-bushel fallback (`flower_field_zones` — zoned `cut_flowers` / `sunflower_flowers`)
**Stage verdict:** Partially functional
## Scope
FLOWER_SALE_UNIT, bushel-only refusal.
Frame: Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Claim verification
- `crop-zones.ts#harvestZone` sets `unit: FLOWER_SALE_UNIT` ('bunch') and null moisture/test weight for flowers (lines 1000-1006) (source-verified).
- `flower-contract.ts#FLOWER_SALE_UNIT='bunch'`, `FLOWER_YIELD_UNIT='bunch/ac'`, `FLOWER_STEMS_PER_BUNCH` 10/8, and `market-sale-paths.ts:58-71` refuses flower lots on bushel-only outlets (source-verified). The 'bushel fallback' premise is stale.
## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Bunch units | engine/flower-contract.ts#FLOWER_SALE_UNIT; crop-zones.ts:1000 | source-verified | yes |
## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
Stage-specific path: FLOWER_SALE_UNIT, bushel-only refusal.
## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | verified from current source |
| Reachable | PASS | verified from current source |
| Executed | PASS | verified from current source |
| Effective | PASS | verified from current source |
| Observable/recoverable | PASS | verified from current source |
| Settled/durable | PASS | verified from current source |
| Repeatable/economical | PASS | verified from current source |
## Linked findings
- F-07: Flower zone lot ids omit the cut ordinal; per-cut history and cross-zone parity are absent
- F-08: There is no flower-cut work-order operation or crew specialty binding
- F-10: Dated audit findings in these folders assert dead helpers and missing observation that current source disproves
## Conclusion
`flower_field_zones` — zoned `cut_flowers` / `sunflower_flowers`: Partially functional. Claims above are source-verified or committed-artifact only; no dispatcher path was re-probed in this pack.

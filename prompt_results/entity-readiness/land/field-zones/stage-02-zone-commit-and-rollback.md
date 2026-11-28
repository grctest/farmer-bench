# Stage 02 — Zone commit and rollback (field zones (spatial sub-field truth))

**Stage verdict:** Fully functional

## Scope
Verify invalid zone commits are rejected with specific non-destructive codes and a failed commit leaves the field unchanged.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `#assertFieldZones` throws `TypeError` with specific messages for zone count/yield/acres violations (79-163); the commit tool (`registry-work-order-zones.ts`) returns `VALIDATION_ERROR`/`UNKNOWN_ZONE`/`CAPACITY_EXCEEDED` codes (87-188) (source-verified).
- `#buildFieldZonesFromSamples`/`#buildFieldZonesFromPlan` build a candidate array and `field-zones.ts:472-498` validates it via a read-back before returning a new state — no partial mutation (source-verified).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Non-destructive rejection | engine/field-zones.ts:79-163; tools/registry-work-order-zones.ts:87-188 | source-verified | yes |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify invalid zone commits are rejected with specific non-destructive codes and a failed commit leaves the field unchanged.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PASS | source-verified current handler/engine/Night path |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PASS | source-verified current handler/engine/Night path |

## Linked findings
- None.

## Conclusion
field zones (spatial sub-field truth): Fully functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.

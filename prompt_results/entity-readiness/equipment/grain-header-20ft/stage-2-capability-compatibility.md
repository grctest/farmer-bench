# Stage 2 — Capability and compatibility

**Entity:** `grain_header_20ft` · **Verdict: Mostly functional** (GH-02)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence is **source-verified** unless noted.

## Full trace

| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool + schema | `configure_machine` with `headerId`/`machineId` (`tools/registry/machinery-configure.ts`); fallback keys in `input-schema-fallbacks.json` | source-verified |
| Handler | `machinery-configure.ts#invoke` calls `checkMachineConfigure` at `:229`; work-order path `registry-work-order-activation.ts:1442` | source-verified |
| Engine mutation | `machinery.ts#checkMachineConfigure:701` (combine-only mount check), `#headerCoversCrop:797` (literal scope), `HEADER_SWITCH_HOURS:636,777` | source-verified |
| Capacity consumers | `engine/scheduler/machine-capability.ts:83,415,741`; `tools/registry-work-orders.ts:740` | source-verified |
| Observation | `observe.ts#buildObservation:2377`; `observe-views.ts` capability view | source-verified |
| Invariant | `invariants.ts#assertStateInvariants` called `tick.ts:103` | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Combine + header accepted; non-combine refused | `machinery.ts:701-794` | source-verified | Executed | PASS |
| Six crops in scope, corn/sorghum/sunflower out | `equipment.json:786-793`; `machinery.ts:797-802` | source-verified + committed-artifact | Effective | PASS |
| ~1 h switch charged | `machinery.ts:636,777`; configure + activation callers | source-verified | Executed | PASS |
| Wrong header not silently corrected | `checkMachineConfigure` returns rejection; `mismatchOverride` explicitly priced | source-verified | Executed | PASS |
| Width reaches capacity; 8 kph from constant | `registry-work-orders.ts:728-740` | source-verified | Effective | PARTIAL (GH-02) |

**Gates:** Exposed PASS · Reachable PASS · Executed PASS · Effective PARTIAL · Observable PASS · Settled PASS · Repeatable PARTIAL (GH-02).

**Findings:** GH-02 (Low) — `working_speed_kph: null` at `equipment.json:776`; publish 8 in catalog.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.

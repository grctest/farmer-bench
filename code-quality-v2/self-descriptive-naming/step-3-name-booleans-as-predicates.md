# Step 3 — Name booleans as predicates

Per the prompt, `enabled`-style flags should read as sentences (`is*`/`has*`/`can*`/`should*`) or be extracted as a well-named predicate helper.

## N-02 — `DomainCapability.enabled` / `.present` (High, open)

```ts
// active-domains.ts:40-46
export interface DomainCapability {
  readonly domain: string;
  readonly enabled: boolean;
  readonly present: boolean;
  readonly note: string;
}
// active-domains.ts:52
const has = (domain: string): boolean => activeDomains(state).includes(domain);
// active-domains.ts:112
if (capability.enabled && !capability.present) { ... }
```

`enabled` means "domain is active"; `present` means "state evidence exists to prove it". The conditions at `active-domains.ts:112` and `observe-alerts.ts:856-857` do not read as predicates, and an external probe literally measures `c.enabled === c.present`, confirming the two are easy to confuse.

Proposed text-only rename: `enabled` → `isActive`, `present` → `hasStateEvidence`, local `has` → `isDomainActive` across the interface, the seven literals (`active-domains.ts:54-106`), the invariant at `:112`, and the read at `observe-alerts.ts:856-857`. Update `tests/unit/engine/crop-animal-expansion.test.ts:644`. **Blocked** by untouchable `agent-*` probe outputs; keep deprecated readonly aliases until authorized — see [findings-and-fixes.md](findings-and-fixes.md).

## N-03 — `AutomationRuleState.enabled` (Medium, open)

```ts
// advanced-systems-state.ts:366-377
export interface AutomationRuleState { ... readonly enabled: boolean; ... }
// automation.ts:143
if (!rule.enabled) continue;
// invariants-advanced-systems.ts:188
if (typeof rule.enabled !== 'boolean') { ... }
```

Proposed: state field → `isEnabled` at those three sites plus the writer at `tools/registry/operations.ts:359` (`enabled: true`). Keep the agent-facing `input['enabled']` at `operations.ts:307` unchanged and map at that boundary; keep the persisted `automation.rules[].enabled` key via an explicit mapping unless a migration is authorized.

## N-04 — `preflightModels(..., enabled)` (Medium, open)

```ts
// season/orchestration.ts:491-499
async function preflightModels(
  attempts, resolveAdapter, enabled: boolean, timeoutMs, signal,
): Promise<Record<string, SeasonModelPreflight>> {
  if (!enabled) return {};
```

The doc above it explains the flag gates credential/listing/tool-capability preflight. Proposed: parameter → `shouldPreflight` at declaration and its single call site (`orchestration.ts:236`), yielding `if (!shouldPreflight) return {};`.

## N-09 — Optional seams with subject-less `enabled` (Low, open)

- `observe.ts:894-897` `marketReport.enabled` is emitted as constant `true` at `observe.ts:1308-1312` whenever the `marketRhythm` seam exists; presence is the real signal. Proposed: `isActive` plus a comment stating presence is the signal.
- `state/types.ts:303-304` `transactionFriction.enabled`, `autoResume.enabled` and `:410` `pausedOrderCarryover.enabled` are presence markers. Only `pausedOrderCarryover.enabled` has real readers (`scheduler/index.ts:905,1298`, both `=== false` / `!== false`). Proposed: `isEnabled` for `pausedOrderCarryover`; for the other two either rename within the same persisted-shape migration or document them as presence-only.

`Observation` is provider-facing, so serialized key changes require a deliberate version decision.

## N-12 / N-13 — Local flags (Low, new)

- `tools/livestock/registry-livestock-bees-actions.ts:412` `const force = input['force'] === true;` gates a branch → `shouldForce` (keep the agent arg `force` unchanged).
- `runner/personas.ts:523` `const strict = ...` → `isStrict` where it reads as a condition.
- `let changed = false;` appears 14 times under `src/farmbench/` (e.g. `engine/machinery-system.ts:493,1078`, `engine/storage-logistics.ts:289`, `runner/replay-cursor.ts:342`). A pattern-level, low-priority rename to `hasChanges` (or a `didStateChange` accumulator) would make `if (changed)` read as a predicate; batch only with a full-call-site sweep.

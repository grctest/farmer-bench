# Step 3 — Name booleans as predicates

Spec §3.3 asks to turn `enabled`-style flags into `is*`/`has*`/`can*` names (or a well-named predicate helper) so conditions read as sentences. The codebase already sets the pattern: `isBankrupt`, `isRankable`, `isKnownToolCode`, `isSuccessfulEnvelope`, `isFailedEnvelope`, `hasDomain`, `isEventActive`, `isToolAvailableInPhase`, `assertNavBreakdownReconciles`.

## F-03 — `DomainCapability.enabled` / `.present` (High)

`src/farmbench/engine/active-domains.ts:40-46`:

```ts
export interface DomainCapability {
  readonly domain: string;
  readonly enabled: boolean;
  readonly present: boolean;
  readonly note: string;
}
```

`enabled` is assigned from `activeDomains(state).includes(domain)` (`:52-106`); `present` means "state evidence that the domain is configured exists". The consuming condition at `:112` reads:

```ts
if (capability.enabled && !capability.present) { /* throw */ }
```

and its mirror at `src/farmbench/engine/observe-alerts.ts:856-857` reads `if (!capability.enabled || capability.present) continue;`. Neither reads as a sentence. Proposed renames: `enabled` → `isActive`, `present` → `hasStateEvidence`; local helper `has` (`:52`) → `isDomainActive`. Result: `if (capability.isActive && !capability.hasStateEvidence)`. Other consumers: `facade.ts:155,211,271` call `assertDomainCapabilities` (unchanged name); test/probe readers in `tests/unit/engine/crop-animal-expansion.test.ts:607` and `agent-extra-readiness/.../probes/probe.ts:25` must move with the fields.

## F-05 — `AutomationRuleState.enabled` (Medium)

`src/farmbench/engine/state/advanced-systems-state.ts:366-377` declares `readonly enabled: boolean` on a standing Night rule; readers are `engine/automation.ts:75` (`if (!rule.enabled) continue;`) and `engine/state/invariants-advanced-systems.ts:188` (`typeof rule.enabled !== 'boolean'`). Proposed: `isEnabled`, giving `if (!rule.isEnabled) continue;`.

**Boundary that must not move:** `tools/registry/operations.ts:304,315,356,364` uses `input['enabled']` and `data: { enabled: ... }` for the `set_automation` tool's agent-facing argument/result. That is an external tool-arg name, not the state field; keep it as `enabled` and map it to `isEnabled` when constructing the rule. Renaming the tool arg would change the provider schema and require a deliberate API decision.

## F-06 — `preflightModels(..., enabled)` (Medium)

`src/farmbench/season/orchestration.ts:491-499`:

```ts
async function preflightModels(attempts, resolveAdapter, enabled: boolean,
                               timeoutMs, signal) {
  if (!enabled) return {};
```

The flag controls whether model credentials/listing/tool capability are probed. Proposed: `shouldPreflight` (predicate form), giving `if (!shouldPreflight) return {};`. Single call site: `orchestration.ts:236`.

## F-09 — `enabled` flags that are always true or never read (Low)

- `src/farmbench/engine/observe.ts:795-799` declares `marketReport: { enabled: boolean; appliedReports: number }`, and `:1170-1177` emits `enabled: true` unconditionally — the slice is only created when the `marketRhythm` seam exists. The truth is already encoded by presence. Proposed (behavior-preserving): rename to `isActive: true` and document that the slice's presence is the real signal; a later change may drop the field, but that is out of scope here.
- `src/farmbench/engine/state/types.ts:303-304,410` declares `transactionFriction?: { enabled: boolean }`, `autoResume?: { enabled: boolean }`, `pausedOrderCarryover?: { enabled: boolean }`. Production reads `market-system.ts:574,590` and `scheduler/index.ts:758,1050` key off the seam's **presence / `=== false`**, not `enabled`. Proposed: rename each to `isEnabled` only if the persisted shape is migrated in lockstep; otherwise document them as presence-only markers. No writer exists in `src/`, so this is a shape question rather than a call-site change.

## F-04 (partial) — `riskCarrying` parameter

`src/farmbench/validity/exploits.ts:335` uses `riskCarrying = false` to choose the margin threshold (`:337-339`). Proposed: `carriesRisk` so `carriesRisk ? RISK_CARRYING_MARGIN_CENTS : MARGIN_RULE_MAX_PROFIT_CENTS` reads as a question. Purely local to `result()`/`buildExploitResult`.

## Rule to carry forward

A boolean's name must answer a yes/no question about a named subject (`isActive`, `hasStateEvidence`, `shouldPreflight`, `carriesRisk`). `enabled` answers "enabled?" without saying what. Do not rename agent-facing tool arguments in the same pass as internal state fields; map at the boundary instead.

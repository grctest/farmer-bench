# Domain-activation tick-set farmer — findings and fixes

Scope: agentic farming operations and system functionality for the domain-activation / fixed-tick-set lens. Farmer home life and succession are out of scope. Every finding cites a file/symbol pair with its live-caller chain, or a `--seed 1` dispatcher probe with the observed result.

## Severity summary

| Severity | Count | IDs | Theme |
|---|---|---|---|
| Critical | 0 | — | No finding blocks the core fixed-system-set guarantee |
| High | 1 | H1 | Capability gate is a no-op at real mutation boundaries |
| Medium | 2 | M1, M2 | Activation is not discoverable or observable for most enterprises |
| Low | 2 | L1, L2 | Capability completeness and name-only set comparison |

Top finding: **H1** — `assertDomainCapabilities` has live callers at run creation, restore and Night ticks, but its failure condition is unsatisfiable, so the documented enforcement gate enforces nothing.

---

## H1 — High: `assertDomainCapabilities` is a vacuous enforcement gate

**File/symbol pair:** `src/farmbench/engine/active-domains.ts#assertDomainCapabilities` (`:110-118`) and `src/farmbench/engine/active-domains.ts#domainCapabilityMap` (`:49-107`).

**Live-caller chain:**
- `src/farmbench/engine/facade.ts:155` — `createRun` calls it after `assertStateInvariants`.
- `src/farmbench/engine/facade.ts:211` — `restoreRun` calls it on the cloned snapshot.
- `src/farmbench/engine/facade.ts:271` — `endPhase` calls it on Night-close / `FARMBENCH_VALIDATE=always` ticks before `runTick`.
- Mirrored advisory consumer: `src/farmbench/engine/observe.ts:1987-1995` uses the same predicate for a high-severity `domain:X is not configured` alert.

So this is **not** an unpublished helper — it is wired into three real boundaries. The defect is that it cannot fail.

**Why:** the guard is `if (capability.enabled && !capability.present) throw`. In `domainCapabilityMap`, `enabled` is derived from the same state-presence expression as `present`:
- livestock: `enabled = livestock.length > 0` (`:57`), `present = Array.isArray(state.livestock)` (`:58`);
- apiary/machinery/storage: same length-based vs `Array.isArray` pairing (`:63-76`);
- manure, aquaculture, extendedSystems: `enabled` and `present` are literally the same expression (`:81-100`).

For array-backed domains, `enabled` being true implies the array exists, hence `present` is true. For the other three the booleans are identical. `enabled && !present` is unsatisfiable for any state that reaches the gate; a genuinely missing seam makes `activeDomains` throw a raw `TypeError` on `.length` first.

**`--seed 1` probe evidence** (`probes/results.json`, `probes/results-midseason.json`):
- `capabilityGate.throwsOnOpening:false`, `throwsAfter:false`.
- After all three activations, `allEqualAfter:true` — every capability row has `enabled === present`.
- Mid-season: `gateThrows:false` at day 181, immediately after `manage_bees establish`, after the second enterprise, and at year end.
- `buildObservation` emitted no domain-configuration alert at any checkpoint.
- The only `enabled !== present` row observed is apiary at opening (`enabled:false, present:true` for an empty array) — the direction the guard ignores.

**Impact:** the documented guarantee in `lat.md/state-model.md#Active domains` ("fails if a dependent system runs without its domain") is false. A misconfigured activation cannot be caught at any boundary, and the agent receives no warning.

**Exact fix:**
1. Store an explicit activation stamp when a domain is activated (e.g. `extendedSystems.activeDomains` written by `buyLivestock`, `manageBees`, `buyMachine`, MMP/pond creation) so `enabled` comes from an independent signal rather than the same presence check.
2. Make `present` configuration-aware: apiary needs a colony with `placementConfigured === true`; machinery needs a delivered machine; storage needs a functional structure; manure needs a filed MMP; aquaculture needs a stocked pond.
3. Use optional chaining in `activeDomains` (`?.length ?? 0`) so a missing seam produces the typed capability error instead of a `TypeError`.
4. Add a regression test that constructs enabled-without-configured state and asserts `assertDomainCapabilities` throws with the domain name in the message; add a positive test that a properly configured activation passes.
5. Re-run both seed-1 probes and assert the previously silent misconfiguration now throws at the Night `endPhase` boundary.

---

## M1 — Medium: the opportunity surface hides the only domain-growing activation

**File/symbol pair:** `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` (`:526`), the `bees` entry at `:139-143` and its visibility predicate at `:360` (`state.apiary.length > 0`).

**Live-caller chain:**
- `src/farmbench/engine/observe.ts#buildObservation` (`:1215-1222`) calls `visibleProfitOpportunities(...)` and slices to `MAX_OBSERVED_OPPORTUNITIES = 8` (`:45`) into `Observation.opportunities`.
- `src/farmbench/tools/registry/profit-levers.ts:17` exposes the same catalog via `get_profit_levers`.
- `lat.md/tools.md#Observations` documents this as the labelled opportunity list an agent can act on.

**`--seed 1` probe evidence:** `getProfitLeversMentionsActivation` was `[true, false, true]` for `buy_livestock`, `manage_bees`, `buy_machine` — `manage_bees` was absent. The observation's 8-item slice was `manage_poultry, plant_field, send_to_processing, manage_livestock, schedule_health_programme, buy_livestock, soil_test, order_imagery`. After `manage_bees action=establish` succeeded, `opportunityMentionsBeesAfterActivation:true`. The `bees` opportunity is therefore visible only after the domain already exists.

**Impact:** in this lens, `manage_bees action=establish` is the only one of the three persona activations that actually grows `activeDomains` (Stage 4). The curated decision surface cannot tell the agent to do it at the moment it matters, even though the raw tool is registered and callable.

**Exact fix:** add a separate capital-gated opportunity in `PROFIT_OPPORTUNITIES`, e.g. `{ id: 'establish_apiary', tool: 'manage_bees', requires: 'cash for a hive and an open colony slot' }`, with visibility `state.finance.cashCents >= hiveValueCents && state.apiary.length < maxColonies`. Keep the existing `bees` opportunity for post-activation honey work. Reserve one slot of the 8-item observation slice for an activation lever so the slice cannot fill entirely with already-active domains.

---

## M2 — Medium: most "add an enterprise" actions do not grow the observed domain set

**File/symbol pair:** `src/farmbench/engine/active-domains.ts#activeDomains` (`:11-35`) and `src/farmbench/engine/observe.ts#buildObservation` (`:1223`, `domains: activeDomains(state)`).

**Live-caller chain:**
- `observe.ts:1223` → `Observation.domains` shown to the agent each round.
- `src/farmbench/runner/dispatcher.ts:1075` → `TOOL_NOT_AVAILABLE` payload reports `activeDomains`.
- `src/farmbench/tools/registry.ts:482,490` → `availableToolsForState` prerequisite filtering.
- Opening state comes from `src/farmbench/engine/scenario.ts#buildStartingState` via `facade.ts:133-141`.

**`--seed 1` probe evidence:** opening state has 1 herd, 10 machines and 6 structures, so `Observation.domains = [farm, livestock, machinery, storage]`. After `buy_livestock` (`OK`, herd `H-002`, 4 head, 600,000 cents) the list is byte-identical. After `buy_machine` (`OK`, `M-11`, 210,000 cents, delivered) it is still byte-identical. Only `manage_bees establish` changes it, adding `apiary` and `bees`. The mid-season probe reproduces this at day 181 and again after the second enterprise.

**Impact:** the user story "activate a new enterprise, observe the active-domain set grow" is false for two of the three documented activation tools. An agent validating its own actions through `Observation.domains` gets no positive confirmation for real, cash-settling purchases.

**Exact fix:** publish an activation/expansion event. Have `buyLivestock` (`registry-livestock-sales.ts:799`), `manageBees` establish (`registry-livestock-bees.ts:88`) and `buyMachine` (`registry/machinery.ts:225`) return `data.domainActivated` / `data.domainExpanded` and append a bounded notice that `buildObservation` surfaces. Or refine the vocabulary in `active-domains.ts` so distinct enterprises map to distinct tags (`dairy`, `poultry`, `value_added`, `energy`) derived from their own seams. At minimum, rename the field to `activeDomainCategories` and document in `lat.md/state-model.md#Active domains` that expanding an already-active category does not re-fire.

---

## L1 — Low: capability map ignores whether a newly active domain is configured

**File/symbol pair:** `src/farmbench/engine/active-domains.ts#domainCapabilityMap` (`:49-107`) and `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees` (establish branch `:88-149`).

**Live-caller chain:** `domainCapabilityMap` → `assertDomainCapabilities` (`active-domains.ts:111`) → `facade.ts:155/211/271`; and `domainCapabilityMap` → `buildObservation` alerts (`observe.ts:1987`).

**`--seed 1` probe evidence:** after day-181 apiary establishment, `results-midseason.json` records `colonyPlacementConfigured:false` while `apiary.present:true` and no alert. `buy_machine` can similarly create an undelivered machine (the probe used `used:true`, which is delivered) that still counts toward `machinery.present`.

**Impact:** "capability present" means "an array/flag exists", not "the seam can perform the domain's work". This is the completeness half of H1 and has the same downstream effect: no warning and no gate.

**Exact fix:** in `domainCapabilityMap`, require `apiary` present only when some colony has `placementConfigured === true`, `machinery` present only when some machine is delivered, and `storage` present only when a usable structure exists. Advertise or require the siting step after `manage_bees action=establish` so the agent can satisfy the predicate.

---

## L2 — Low: `assertSameSystemSet` compares names only

**File/symbol pair:** `src/farmbench/engine/tick.ts#assertSameSystemSet` (`:105-119`) and `#runTick` (`:72-98`).

**Live-caller chain:** `dispatcher.ts:414-415` builds both sets → `phase-advance.ts:105 endPhase(run, session.systems, session.expectedSystems)` → `facade.ts:281-287 runTick(..., expected)` → `tick.ts:79-81 assertSameSystemSet`. This is a genuinely live gate; the finding is about its resolution, not its wiring.

**`--seed 1` probe evidence:** the assertion never throws across opening, three activations, day-181 activation, a second enterprise, and the 1460-tick year — correct behaviour. But `standardSystemNames` and `createStandardSystems` are option-driven and the option object is captured once at session creation (`dispatcher.ts:386-415`), so a same-name/different-config substitution would still pass.

**Impact:** "same system set" is a weaker claim than "same physics". Domain activation cannot itself cause a substitution (Stage 5), but a future option-plumbing bug could evade the gate.

**Exact fix:** attach a deterministic fingerprint of the relevant `StandardSystemOptions` slice to each assembled system (or store one hash on the session) and compare `name:fingerprint` pairs in `assertSameSystemSet`. Optionally require `expected` whenever a non-empty `systems` array is passed to `runTick`, closing the explicit-systems bypass described at `facade.ts:226`.

---

## Verified working (not findings)

- `createStandardSystems` / `standardSystemNames` are state-independent and invariant across all activations and the full year (Stages 5–6).
- `assertSameSystemSet` is invoked on real dispatcher ticks through a complete live-caller chain (Stage 6).
- `buy_livestock`, `manage_bees action=establish` and `buy_machine` are registered, reachable, functional and settle real cash/entities (Stage 4).
- Fallback schemas expose the handler arguments those tools need (Stage 1; `input-schema-fallbacks.ts#fallbackArgKeysFor`).
- Baseline and pivot seed-1 runs are deterministic and comparable with identical system sets (Stage 7).
- Every helper named in `lat.md` for this lens has live callers; none is dead code.

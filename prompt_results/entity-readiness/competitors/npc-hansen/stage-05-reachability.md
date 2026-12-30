# Stage 5 — Reachability

Does `get_competitors` through `advancedSystemsToolEntries` give an enabling
tool and a specific refusal when the queue is full?

**Result: Pass (source-verified)** on exposure/reachability; the full-queue
refusal lives on the booking tools, not on `get_competitors` itself
(**NH-L2, Low** scope/naming caveat). No runtime probe.

## Evidence matrix

| Requirement | Public surface / predicate | Handler & engine mutation | Availability | Persisted state | Observation | Ledger & NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|
| Exactly one registration | `TOOL_REGISTRY` entry `get_competitors` | `competitorsTool` in `advancedSystemsToolEntries`; `registry.ts` spreads `advancedSystemsToolEntries` (filtering only `get_delegation_status`) | `TOOL_BY_NAME` throws on a duplicate name; only one `name: 'get_competitors'` exists | none | — | — | `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`, `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | `source-verified` |
| Correct phase/domain | `domain: 'competitors'`, `action: 'get_status'`, `phase: '*'`, `readOnly: true` | n/a | `toolsForPhase` includes it in morning/afternoon/evening/night/reflection | — | — | — | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` | `source-verified` |
| Provider-visible | `providerVisibleTools()` → `exportToolSchemas()` | `isAgentAdmitted` passes (not placeholder, `agentSafe !== false`) | no prerequisite, no `available` predicate → admitted in every phase | — | — | — | `src/farmbench/tools/registry.ts#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState` | `source-verified` |
| Advertised to text-only agents | prompt tool list | `EXPANSION_TOOL_NAMES` includes `get_competitors`, `get_shared_market`, `get_elevator_slots` so the 200-name slice cannot drop them | — | — | — | — | `src/farmbench/providers/prompt.ts` | `source-verified` |
| Argument schema & validation | generated `inputSchema` (no declared schema; no required args) | `normalizeToolArgKeys` then `validateToolArgs`; `{}` is valid | read-only tools use `aliasExpandedSchema` | — | — | — | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | `source-verified` |
| Dispatcher invocation | `invokeTool(session, 'get_competitors', {})` | phase gate → prerequisite → validation → `competitorsTool.invoke` → returns the same `state` with `code: 'OK'`; no mutation, no idempotency side effects | per round | not changed | data payload | none | `src/farmbench/runner/dispatcher.ts#invokeTool`, `#invokeToolCore` | `source-verified` |
| Enabling tool for the arena | `get_competitors` is itself the discovery tool; observation `elevator` slice names `get_elevator_slots` | — | — | — | observation alerts / slices | — | `src/farmbench/engine/observe-views.ts` (`elevator` slice) | `source-verified` |
| Specific full-queue refusal | `schedule_delivery` returns `SLOT_FULL` with `npcBookedBu`, `booked`, `capacityBu`, `nextAvailableDay`; `haul_load` returns `SLOT_REQUIRED` until a booking exists | booking gate compares `booked + npcBooked + bushels` to `receivingCapacityBu` | phase `M/A/E` for `schedule_delivery` | no mutation on refusal | refusal code is non-destructive; `nextAvailableDay` is an actionable retry | no ledger movement | `src/farmbench/tools/registry/logistics.ts#schedule_delivery`, `#haul_load`, `#competitorQueueBuForDay` | `source-verified` |

## Notes on the reachability contract

- `get_competitors` is a read-only status tool. It intentionally does not
  refuse; `SLOT_FULL` is produced by the booking gate. The prompt's phrase
  "a specific refusal when the queue is full" is satisfied end-to-end by the
  three-tool chain: `get_competitors` / `get_elevator_slots` (state) →
  `schedule_delivery` (`SLOT_FULL` + `nextAvailableDay`) → `haul_load`.
- `get_shared_market`'s `service` argument is the only competitor-domain tool
  argument with an enum; `validateToolArgs` runs the enum and the handler
  repeats `allowedServices`. Everything else in the domain takes no argument.
- The `get_competitors` handler ignores any supplied keys (it reads no args) and
  is not registered as a dry-run tool (`competitors` is not in
  `DRY_RUN_DOMAINS`).

## Caveat

NH-L2: if a caller wants the queue's "next free day" before attempting a
booking, the answer is spread across three tools and `get_competitors`'s
summary is a 7-day total (not per-day). No refusal is lost — the booking gate
still refuses safely with a recovery hint — so this is a Low finding.

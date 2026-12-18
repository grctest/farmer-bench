# Stage 1 — Identity, catalog and discovery

**Stage verdict: Fully functional**
**Evidence class: source-verified** (static). No runtime probe was performed; no dispatcher success is claimed.

## Scenario / provenance
Seed / ruleset / opening scenario / horizon: **none used**. This stage is source-only; no fixed-seed runtime evidence was consulted. The catalog JSON is a shipped artifact read directly from current source, treated as current catalog truth (`src/farmbench/catalog/data/equipment.json`).

## Requirement
Exactly one `roller` entry with the stated literals, `EQUIPMENT_OPERATIONS` exposing `roll`, provider-visible publication through `machineryToolEntries`, no shadow/duplicate entry, no silent class upgrade, and the three prices consumed as price/residual/lease.

## Evidence matrix

| Gate | Verdict | Source symbol | Evidence |
|---|---|---|---|
| Exposed — one catalog entry | Pass | `equipment.json#machines` | 36 machines; exactly one `id: "roller"`; `parseEquipmentCatalog` throws on duplicate ID (`equipment.ts:197-204`). |
| Literals | Pass | `equipment.json` roller row | `name "Roller"`, `kind "roller"`, `tier "T1"`, `mount "tractor"`, `required_power_hp 75`, `working_width_m 6.1`, `capabilities ["roll"]`, `purchase_price_cents 700000`, `used_price_cents 367500`, `lease_cents_per_month 15750`, `lead_time_days 0`. |
| `roll` is a real operation | Pass | `equipment.ts#EQUIPMENT_OPERATIONS` (line 8-30) | `'roll'` is a member; `OperationSchema` union admits it; `assertOperationCoverage` requires a chain for every operation. |
| Provider-visible publication | Pass | `machineryToolEntries` (`tools/registry/machinery.ts:634`), `get_machinery_status` (line 638) | Status tool emits `equipmentCatalog` from `context.catalog.equipment.machines` with `equipmentId, name, kind, tier, leadTimeDays, purchasePriceCents, usedPriceCents, leaseCentsPerMonth, workingWidthM, capabilities` — the roller is named as a distinct implement, not collapsed into a generic alias. `providerVisibleTools()` filters only `placeholder`/`agentSafe`; no placeholder roller entry. |
| No T1/75 hp upgrade | Pass | `equipment.ts#validateMachine`, `assertNoOrphanImplements` | Catalog row is authoritative; `utility_tractor_75` exists at exactly 75 hp and satisfies the orphan check; no code upgrades the roller class. |
| Prices consumed, not inert | Pass | `buy_machine` handler (machinery.ts registry:866-892, 1162-1196), `lease_machine` handler (1742, 1869, 1923), `machinery.ts#realisticResaleValueCents` | Purchase 700000 and used 367500 set `costCents`; lease 15750 is the monthly authority for month 1 and the 11 scheduled payments; purchase price stamps `fullConditionValueCents`, which resale and sale quotes read. |

## Complete trace
- **Public tool/action + schema:** `get_machinery_status` (phase `*`, domain `machinery`), `buy_machine` / `lease_machine` (phase `M/A/E`). Schemas generated from fallback plus closed registry schema; price-like caller args are echoed as `ignoredArgs` (`IGNORED_SELL_MACHINE_PRICE_KEYS`), so caller labels cannot redefine identity/economics.
- **Registration / availability predicate:** `TOOL_REGISTRY` sorted + name-uniqueness asserted (`registry.ts:844-917`); `providerVisibleTools()` → `isAgentAdmitted` (`placeholder !== true && agentSafe !== false`); `availableToolsForState` applies phase/domain/`available`/`prerequisite`.
- **Handler:** `get_machinery_status` reads `context.catalog.equipment.machines`; discovery is a read, no mutation.
- **Engine mutation:** none in this stage; catalog is read-only.
- **Scheduler/Night caller:** none required; status is callable any phase.
- **Persisted state / invariants:** none changed; dispatcher runs `assertStateInvariants` on post-invoke state (`runner/dispatcher.ts:1618-1620`).
- **Observation / alert:** the status tool itself is the discovery observation; it includes catalog lead times and prices.
- **Ledger / NAV settlement:** none at discovery.
- **Exact source symbols:** `catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`, `#validateMachine`, `#assertNoOrphanImplements`, `#assertOperationCoverage`; `catalog/data/equipment.json#machines[id=roller]`; `tools/registry/machinery.ts#machineryToolEntries`, `#get_machinery_status`.

## Resolved since prior audit
No prior finding specific to stage 1 was open. The earlier report's "identity/catalog" stage was already Fully functional; re-derived from current source and confirmed.

## Findings
None at this stage. (The used-price/NAV economics belong to stage 2 / finding ROLL-USED-NAV.)

Back to the [pack index](README.md).

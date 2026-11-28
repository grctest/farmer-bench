# Stage 1 — Orientation

Stage verdict: **Partially functional**. Evidence: **source-verified**.

## Scope

`get_fish_pond_status`, `get_observation`, `get_profit_levers`, `get_enterprise_status`; pond tools and aquaculture domain discoverability before construction; generic enterprise status pond rows.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | pond tools in `cropAnimalExpansionToolEntries` registered once; status reads registered. | source-verified |
| Reachable | pond tools gated on `hasDomain('aquaculture')` / pond presence; reads provider-visible. | source-verified |
| Executed | `fishPondStatus` projects persisted pond state. | source-verified |
| Effective | catalog provisional price resolves from `PROVISIONAL_REGISTER` via `fishProvisionalPrice`. | source-verified |
| Observable/recoverable | `get_enterprise_status` is generic and may omit pond rows; dedicated `get_fish_pond_status` is the reliable readout. | source-verified |
| Settled/durable | read-only, no cash effect; NAV buckets for structures/inventory separate. | source-verified |
| Repeatable/economical | read-only and repeatable. | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_fish_pond_status`, `get_observation`, `get_profit_levers`, `get_enterprise_status`.
- **Registration and availability predicate:** Pond tools in `cropAnimalExpansionToolEntries`; phase M/A/E and N as published; reads phase `'*'`.
- **Handler:** `fishPondStatus` and `buildObservation` project pond state; `fishProvisionalPrice` tags `source: 'catalog'`.
- **Engine mutation:** None.
- **Scheduler / Night caller:** Read-only; canonical `aquaculture` tick advances growth.
- **Persisted state and invariants:** `assertExpansionState` validates optional pond seams.
- **Observation / alert:** Dedicated pond status is authoritative; generic enterprise status may omit pond rows (partial observability).
- **Ledger / NAV / settlement:** Read-only; structures/inventory NAV via `computeDetailedNav`.

Exact source symbols: src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries; src/farmbench/engine/animal-enterprises.ts#fishPondStatus:295-332 / #fishProvisionalPrice:73-100; src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/state/invariants-extra.ts#assertExpansionState.

## Positive path

An agent discovers the seven pond tools and reads `get_fish_pond_status` plus catalog-backed provisional economics before building.

## Negative / guard path

Do not treat a generic enterprise status with no pond rows as a pond catalogue; use the dedicated status tool.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).

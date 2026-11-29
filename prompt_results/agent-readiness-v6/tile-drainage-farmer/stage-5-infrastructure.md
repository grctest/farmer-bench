# Stage 5: Infrastructure — tile-drainage-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | `register`/`inspect`/`repair_infrastructure_asset` registrations | source-verified |
| Reachable | Capabilities, cash, field prerequisites | source-verified |
| Executed | Night failures via `advanceInfrastructureNight` | source-verified |
| Effective | Failed assets block field work via `infrastructureBlocksField` | source-verified |
| Observable | Notices + enabling tools | source-verified |
| Settled | Repair cash posted once | source-verified |
| Repeatable | Unique asset ids; invariants asserted | source-verified |

## Trace (source-verified)

`INFRASTRUCTURE_ASSET_KINDS` cover ditches, culverts, lanes and entrances; seeded Night failures produce notices and block field work until repair, with `assertInfrastructureState` guarding uniqueness.

## Positive path

A failed lane blocks work and a repair restores it with one debit.

## Negative / guard path

A healthy asset blocks nothing and cannot be double-repaired.

## Exact source symbols

- `engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS#infrastructureBlocksField#advanceInfrastructureNight#assertInfrastructureState`
- `engine/automation.ts#runNightAutomations`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

# Stage 2 — Build

Stage verdict: **Fully functional by source**. Evidence: **source-verified** (F14-01 fixed and re-verified).

## Scope

`build_fish_pond fieldId=... acres=...`; owned/unoccupied field requirement, capital and structure postings, unique pond/structure ids, NAV and the exact enabling-tool response.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `build_fish_pond` registered once with field/acres schema. | source-verified |
| Reachable | Requires an owned, unoccupied parcel; lease is not sufficient. | source-verified |
| Executed | `buildFishPond` posts capital and creates pond + structure ids. | source-verified |
| Effective | Pond appears in `extendedSystems.aquaculture.ponds`; structure in NAV. | source-verified |
| Observable/recoverable | Non-owned field → `FIELD_NOT_OWNED` with `enablingTool: 'buy_land'` (animal-enterprises.ts:627-630). | source-verified |
| Settled/durable | Capital posted once; unique id per pond/structure. | source-verified |
| Repeatable/economical | Second build on the same field rejected; third pond within `MAX_FISH_PONDS`. | source-verified |

## Complete trace

- **Public tool / action and schema:** `build_fish_pond` (`fieldId`, `acres`) in `cropAnimalExpansionToolEntries`.
- **Registration and availability predicate:** Aquaculture domain and owned/unoccupied field.
- **Handler:** `buildFishPond` (609-692) validates tenure, posts capital, creates structure and pond state.
- **Engine mutation:** Pond added to `extendedSystems`; structure added to `structures`.
- **Scheduler / Night caller:** None at build; canonical tick takes over after pond presence activates the domain.
- **Persisted state and invariants:** `assertExpansionState` validates optional seam; unique ids.
- **Observation / alert:** `FIELD_NOT_OWNED` names registered `buy_land` enabling tool.
- **Ledger / NAV / settlement:** Pond capital posted once; structure in NAV structures bucket.

Exact source symbols: src/farmbench/engine/animal-enterprises.ts#buildFishPond:609-692; src/farmbench/engine/state/invariants-extra.ts#assertExpansionState; src/farmbench/engine/scoring.ts#computeDetailedNav.

## Positive path

Build a pond on an owned unoccupied field; assert capital posting, structure id and pond status.

## Negative / guard path

Build on a leased field; assert `FIELD_NOT_OWNED` with `buy_land` enabling tool and unchanged state/ledger.

## Findings raised in this stage

None (F14-01 fixed and re-verified). See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).

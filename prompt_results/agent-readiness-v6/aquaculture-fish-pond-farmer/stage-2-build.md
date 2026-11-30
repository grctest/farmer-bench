# Stage 2 — Build

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source** (F14-01 re-verified fixed).

## Scope

`build_fish_pond(fieldId, acres)`; owned/unoccupied field requirement, capital and structure postings, unique pond/structure IDs, NAV, exact enabling-tool response.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | One registration with required `fieldId`/`acres`; aliases normalized. | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:417-490`; `TOOL_ARG_KEYS_BY_NAME` | source-verified | Pass |
| Reachable | Requires an owned, unoccupied field; lease is rejected (`FIELD_NOT_OWNED`, enabling `buy_land`). | `src/farmbench/engine/animal-enterprises.ts#buildFishPond:627-631` | source-verified | Pass |
| Executed | Handler calls engine `buildFishPond`, which posts capital and creates a structure/pond with unique ids. | `crop-animal-expansion.ts:417-490`; `animal-enterprises.ts#buildFishPond` | source-verified | Pass |
| Effective | Pond enters optional aquaculture seam; structure value enters NAV; stocking tool becomes enabling next step. | `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState`; `scoring.ts#computeDetailedNav` | source-verified | Pass |
| Observable / recoverable | Rejection names `buy_land`; insufficient cash/occupied field returns specific code without mutation. | `animal-enterprises.ts#buildFishPond` | source-verified | Pass |
| Settled / durable | Capital posted once; structure/pond ids unique and invariant-checked. | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Pass |
| Repeatable / economical | Additional ponds possible on other owned fields; profitability not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `build_fish_pond` (`fieldId`, `acres`); phase M/A/E.
- **Registration / availability predicate:** owned-field precondition enforced in handler.
- **Handler:** calls `buildFishPond`, which validates parcel tenure, posts structure capital and appends pond.
- **Engine mutation:** pond + structure created; cash debited.
- **Scheduler / Night caller:** none at construction; pond advances in Night growth once stocked.
- **Persisted state / invariants:** expansion invariants validate optional seam.
- **Observation / alert:** enabling tool `stock_fish_pond` named on success.
- **Ledger / NAV / settlement:** capital posted once; structure in NAV.

## Positive path

Build on an owned, empty field; assert pond id, structure id, NAV effect and `stock_fish_pond` as next tool.

## Negative / guard path

Build on a leased or occupied field; assert `FIELD_NOT_OWNED`/field-occupied rejection with unchanged state and ledger.

## Findings raised in this stage

None (F14-01 re-verified fixed). See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/animal-enterprises.ts#sellFish`, `src/farmbench/engine/animal-enterprises.ts#fishPondStatus`, `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`. Historical stage analysis above is retained; no runtime probe was run.

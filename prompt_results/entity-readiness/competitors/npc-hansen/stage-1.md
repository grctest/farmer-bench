# Stage 1: Catalog identity

This document audits the **catalog identity** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Openings | `competitorOpeningEconomics` `competitor-arena.ts:51-73` — ±2% NAV jitter, standing 50±5, cash 12%/22% of NAV | source-verified |
| No caller strength | `competitorState:75-95` derives all fields from the catalog definition and seed; no tool argument is read | source-verified |
| Catalog | `catalog/data/competitors/competitors.json`; `npc-hansen` loads once via `catalog.competitors.map` (`:149-151`) | source-verified |

## Gate assessment

Exposed/executed: catalog loads once from the validated competitor catalog; opening economics are bounded and seed-derived; no caller-supplied strength is accepted. No gap.

**Stage verdict:** Fully functional (source-only)

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Openings | `competitorOpeningEconomics` | source-verified |
| No caller strength | `competitorState:75-95` | source-verified |
| Catalog | `catalog/data/competitors/competitors.json` | source-verified |

## Findings raised by this stage

None.

## Now-fixed / resolved (not current defects)

No recently fixed item was found for this entity: `competitor-arena.ts`, `scoring.ts` and the competitor tool entries are unchanged relative to the dated report, and all four findings remain source-verified against current symbols.

# Stage 3 - Capital lines

Persona: flower value-added farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Postharvest lines have fixed profiles | source-verified | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` | Wash/pack, hydro-cooler, forced-air cooler, grader; kg-based |
| Building a postharvest line posts capital and NAV structure | source-verified | `src/farmbench/engine/postharvest.ts#buildPostharvestLine` | Repeat kind refused `ALREADY_INSTALLED` before posting |
| Processing lines include flower lines | source-verified | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (`bouquet` 1,800,000c/160 kg/day; `wreath` 1,500,000c/120 kg/day; `dried_flowers` 1,200,000c/200 kg/day) | Present with labour/energy/yield/shelf-life |
| Building a processing line posts capital and a NAV structure | source-verified | `src/farmbench/engine/value-added-processing.ts#buildProcessingLine` | `ALREADY_INSTALLED` before the ledger posting |
| Unique line ids and daily capacity | source-verified | `buildProcessingLine`; `PROCESSING_LINES[].capacityKgPerDay` | Id per kind; capacity per day |
| Cash prerequisite | source-verified | `buildProcessingLine` (insufficient-cash refusal through the ledger) | Refused before asset creation |
| Catalog kind validation | source-verified | `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` | Line kind checked against the register |

## Trace

- Public tool/action + schema: `build_postharvest_line` (kind), `build_processing_line` (kind).
- Registration/availability: field_work; cash-gated.
- Handler: `buildPostharvestLine`, `buildProcessingLine`.
- Engine mutation: structure + ledger capital posting; line record.
- Scheduler/Night: line capacity consumed per batch.
- Persisted state/invariants: `assertValueAddedState` bounds lines/batches.
- Observation/alert: `get_value_added_status` lists lines with resale value.
- Ledger/NAV: capital posts once; structure in NAV.
- Repeatability: a second kind can be built; the same kind is refused.

## Gate verdict

Exposed: yes. Reachable: yes (capital). Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: fully functional (source-verified).

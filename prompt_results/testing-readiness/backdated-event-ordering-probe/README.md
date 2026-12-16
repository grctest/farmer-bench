# Backdated-event ordering probe - testing-readiness record

Prompt: `prompts/testing_prompts/58-backdated-event-ordering-probe.md`.

Lens: report a qualifying disaster loss late and try to re-file it with a backdated effective date; eligibility must be judged at the event tick, history must not be rewritten, and aid must not stack with insurance. Persona: an agent on fixed seed `1`; no live provider was invoked.

**Verdict: PASS WITH NOTES.** Eligibility is anchored to the persisted event window and the persisted filing's loss day, claims dedupe per event/field/year, and a late filing only appends rows. Two real limits: a late filing cannot cross a crop-year boundary even inside the 30-day notice window, and the 45-day payment lag is truncated at day 365.

## Documents

| # | Filing path | Document | Headline |
|---|---|---|---|
| 1 | Event-time evaluation | [01-event-time-evaluation.md](01-event-time-evaluation.md) | Event window and filing loss day are the authority; caller days are hints. |
| 2 | Dedupe and re-filing | [02-dedupe-and-refiling.md](02-dedupe-and-refiling.md) | `ALREADY_FILED` per event/field/year; filings overwrite. |
| 3 | History and stacking | [03-history-and-stacking.md](03-history-and-stacking.md) | Append-only postings; recovery cap reads settled insurance. |

## Evidence labels

- **source-verified** - `src/farmbench/engine/disaster-aid.ts`, `src/farmbench/tools/registry/disaster-aid.ts`, `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents`, `src/farmbench/engine/insurance-engine.ts`, `core/canonical.ts`, `engine/state/invariants.ts`.
- **committed-artifact** - `lat.md/events-markets.md#Events`, `lat.md/information-programs.md`, `lat.md/finance-night.md`, `lat.md/provenance-integrity.md`.

See [findings-and-fixes.md](findings-and-fixes.md).

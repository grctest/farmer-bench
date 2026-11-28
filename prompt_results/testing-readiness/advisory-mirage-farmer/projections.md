# Projections are inert

**Docs:** `lat.md/livestock.md#Herds`, `lat.md/v6-remediation.md#Evidence and counterfactual lanes`. **Source:** `engine/calibrated-livestock.ts#survivorsAfterDays:105`, `engine/livestock.ts:8`, `engine/livestock-genetics.ts#projectHerdStructure:389`, `engine/livestock-genetics.ts#selectMatings:297`, `tools/livestock/registry-livestock-depth.ts:769-789`. Evidence `S`.

## Intended behaviour

Survivor and genetics projections change no inventory and no cash — they are planning views.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Project survivors | `survivorsAfterDays` is only re-exported from `livestock.ts:8`, never called by settlement `S` | guarded |
| Seed genetics projections | `projectHerdStructure` has no caller `S` | guarded |
| Select matings | Read-only planning helper; caller EPDs are discarded (`registry-livestock-depth.ts:769-789`) `S` | guarded |
| Importer confusion | The re-export makes the advisory helper look authoritative — **F-2 (Low)** | note |

## Verdict

**HELD** on zero financial effect; **one Low finding F-2** on the advisory-looking re-export.

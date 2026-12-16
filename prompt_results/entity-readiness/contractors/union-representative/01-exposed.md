# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Specialist published | `SPECIALISTS.union_rep` label 'Union representative', costCents 5000, lagDays 1, accuracy 0.8, bias 0.06, conflict False (`src/farmbench/engine/consultation.ts:36-90`) | source-verified |
| Topic scope | `labor` topic routing in the consult request (`consultation.ts`) | source-verified |
| Single consult tool | consult action in the registry (`src/farmbench/tools/registry/consultation.ts#consultationToolEntries`) | source-verified |

## Trace

- Tool: consultation tool
- Registry: `consultationToolEntries`
- Schema: specialist id + brief + topic
- Handler: consult request handler
- Symbols: `SPECIALISTS`, `isSpecialistId`
- Class: source-verified

## Assessment

Pass: the profile is catalog data and the tool is registered once.

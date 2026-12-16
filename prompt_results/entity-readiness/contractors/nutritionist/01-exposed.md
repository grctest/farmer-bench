# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Specialist published | `SPECIALISTS.nutritionist` label 'Nutritionist', costCents 12000, lagDays 2, accuracy 0.82, bias 0.1, conflict True (`src/farmbench/engine/consultation.ts:36-90`) | source-verified |
| Topic scope | `nutrition` topic routing in the consult request (`consultation.ts`) | source-verified |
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

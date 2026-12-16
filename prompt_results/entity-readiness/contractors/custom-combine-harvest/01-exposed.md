# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Service id and label published | `CONTRACTOR_SERVICE_IDS` includes `combine_harvest`; `CONTRACTOR_SERVICE_LABELS['combine_harvest'] = 'Custom combine harvest'` (`src/farmbench/engine/contractor-capacity.ts:27-56`) | source-verified |
| One booking tool | `hire_contractor` entry (`src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`) | source-verified |
| Availability gate | `externalLaborAllowed` | source-verified |

## Trace

- Tool: `hire_contractor`
- Registry: machinery domain entry order 72
- Availability: `externalLaborAllowed`
- Handler: `hireContractorToolEntry.invoke`
- Symbols: `CONTRACTOR_SERVICE_IDS`, `CONTRACTOR_SERVICE_LABELS`
- Class: source-verified

## Assessment

Pass: the service is discoverable through the quote/status readouts and the single tool.

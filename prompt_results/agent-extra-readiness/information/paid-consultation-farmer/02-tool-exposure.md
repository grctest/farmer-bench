# Stage 2 — Tool exposure

Consultation request tools are registered, routed and callable. **Works.** [source-verified]

- `requestConsultation` is called from `src/farmbench/engine/commands.ts:135`, `src/farmbench/tools/registry/consultation.ts:156,331`, and `registry/letters.ts:50` (routed `union_notice`), so both direct and routed paths exist.
- `manage_consultation` is in `TOOL_REGISTRY` via `registry.ts:141`; `consult_union_rep` books the same paid labour-topic consult. [source-verified]
- Night reply processing is live: `advanceConsultationNight` is called from `src/farmbench/engine/finance-system.ts:145`. [source-verified]

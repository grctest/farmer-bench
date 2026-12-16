# Stage 2 — Tool exposure

Question: is the consultation request registered, routed and callable from a fixed-seed `--seed 1` run?

## What works

- `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` registers `manage_consultation` at order 92.6, domain `observe`, phase `M/A/E`, with a closed `inputSchema` and an `allOf/anyOf` requirement tying `action: request` to specialist, topic and brief (source-verified).
- Dispatch goes through `src/farmbench/runner/dispatcher.ts#invokeTool`; the handler routes `request`, `status`, `cancel`, `apply_advice` and second-opinion verbs.
- The engine `requestConsultation` validates the specialist id, topic membership and specialist-topic scope before any ledger work.

## What is broken or missing

- Nothing at this stage.

## Evidence

- Source-verified: `tools/registry/consultation.ts`; `engine/consultation.ts#requestConsultation`.

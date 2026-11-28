# Validation boundary audit — re-audit (current source)

Read-only re-audit of catalog, tool-argument, provider-payload and persisted-read trust boundaries. All prior findings were re-checked against current source.

**Verdict:** generated tools are now closed-schema, and the failed-batch rollback correctly flips earlier envelopes to rejected. But the closed schema was enabled with an incomplete key catalog: `enforcePayback` is missing from `ALL_TOOL_ARG_KEYS`, `schema-handler-parity.test.ts` fails, and many dispatcher tests now return `VALIDATION_ERROR` for previously accepted calls. Provider/persisted seams are deliberately shape-checked, which is documented.

Key documents: [findings-and-fixes.md](findings-and-fixes.md), [boundary-acceptance-rejection-matrix.md](boundary-acceptance-rejection-matrix.md), [verification.md](verification.md). No repository file was changed.

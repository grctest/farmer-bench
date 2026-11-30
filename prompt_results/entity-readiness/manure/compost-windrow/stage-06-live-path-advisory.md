# Stage 06 — Live path versus advisory

**Stage verdict:** Live with one inert labour seam (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `buildCompostPile`/`turnCompost`/`applyFinishedCompost` live in tool | `tools/manure-storage.ts:160-212` | source-verified |
| `advanceManureStorageNight` live in `finance-system.ts` | `:53,147` | source-verified |
| Guardrail helpers live | `manure-storage.ts:1061`; `tools/manure.ts:595`; `:511,630,1076` | Now-fixed — source-verified |
| Labour hours recorded but not charged or gated | M-07 evidence above | **M-07** — source-verified |

**Trace:** tool handler → engine → Night → soil amendment → ledger. The compost mass path is implemented; the documented labour requirement is a recorded-but-inert seam.

**Findings:** [M-07](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `waste-system.ts#manureStorageSafe`, `manure-storage.ts#manureReconciliation (both live)`. No dispatcher probe, live provider, `bun test` or full suite was run.

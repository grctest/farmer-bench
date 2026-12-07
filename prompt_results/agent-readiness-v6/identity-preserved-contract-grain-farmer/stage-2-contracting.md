# Stage 2 — Contracting

Tools: `sign_specialty_contract` (`M/A/E`), `file_specialty_document` (`M/A/E`); forward family stays separate (`sign_marketing_contract`). Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Both tools registered with schema extras | source-verified | `src/farmbench/tools/registry/markets-specialty.ts:372,560`; `registry.ts:327,331` |
| Reachable | Requires a published programme; filing requires an existing contract | source-verified | `markets-specialty.ts:579` (`enablingTool: sign_specialty_contract`) |
| Executed | Signing creates a real contract record with premium terms, obligations, required documents | source-verified | `markets-specialty.ts:372-377` |
| Effective | Filed document ids gate identity; duplicate signing/delivery validation handled in handler | source-verified (schema/description) | `markets-specialty.ts`; `specialty-contracts.ts#programmeIdForContract:615` |
| Observable/recoverable | Contract visible via terms/status; missing document surfaces filing tool | source-verified | `markets-specialty.ts:579`; `observe-alerts.ts#namedDeadlines:554-571` |
| Settled/durable | Contract persisted on the specialty seam | source-verified | `lat.md/state-seams.md`; `specialty-contracts.ts` |
| Repeatable/economical | Multiple contracts structurally possible | not re-probed | — |

## Trace

- **Tool/schema:** sign takes programme id; file takes contractId and a published document id.
- **Registration/availability:** phase `M/A/E`.
- **Handler:** `signSpecialtyContract` / document filing in `markets-specialty.ts`.
- **Engine mutation:** specialty contract state appended.
- **Scheduler/Night caller:** none at signing.
- **Persisted state/invariants:** signed contract seam (`SpecialtyContractsState`).
- **Observation/alert:** delivery deadline appears in `namedDeadlines` (see F25-01).
- **Ledger/NAV:** no cash at signing.
- **Source symbol:** `src/farmbench/tools/registry/markets-specialty.ts` (`sign_specialty_contract`, `file_specialty_document`), `src/farmbench/engine/specialty-contracts.ts#programmeIdForContract`.

## Verdict

Technically functional on read evidence. No caller-price or duplicate-signing defect was established in the schema/description pass; handler internals were not exhaustively traced.

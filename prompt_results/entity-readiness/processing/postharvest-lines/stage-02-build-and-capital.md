# Stage 2 — Build and capital

Verifies line purchase charges state-derived capital, creates a NAV-bearing structure and guards duplicates.

| Claim | Evidence | Class |
|---|---|---|
| One registry entry, phase M/A/E | `tools/registry/crop-animal-expansion.ts#build_postharvest_line:68-93` domain `field_work` | source-verified |
| Handler derives kind | `stringArgAny(input,'lineKind','kind')` → `isPostharvestLineId` → `buildPostharvestLine` | source-verified |
| Capital from state, not caller | `engine/postharvest.ts#buildPostharvestLine:325-360`; `profile.capitalCents`, ledger `equipment` debit / `cash` credit | source-verified |
| Idempotence + cap + funds guards | `#ALREADY_INSTALLED:328-330`, `RECORD_CAP_EXCEEDED:331-333`, `INSUFFICIENT_FUNDS:334-336` (all precede ledger) | source-verified |
| NAV-bearing structure | `:372-382` adds `StructureState` with `resaleValueCents: profile.capitalCents`; `engine/scoring.ts#computeNav` reduces `structures:559` | source-verified |

**Trace:** tool → `buildPostharvestLine` → `postLedgerEntry` → `structures[]` + `extendedSystems.postharvest.lines[]` → `finance.cashCents` → `get_postharvest_status`/NAV. A failed build returns before any mutation.
**Verdict:** PASS.

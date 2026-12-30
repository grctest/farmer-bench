# Tools — are `specialtyMarketToolEntries` exposed and routed by the dispatcher?

## Answer

**Yes. All six specialty tools are registered and dispatchable.**

`src/farmbench/tools/registry.ts:85` imports `specialtyMarketToolEntries` and `registry.ts:172` spreads it into the assembled registry. Dispatcher invocation resolves them by tool name (probes below called each through `invokeTool`).

| Tool | Phase | Domain | Live action |
|---|---|---|---|
| `sign_specialty_contract` | M/A/E | markets | signs a programme into a persisted contract + scheduled delivery |
| `file_specialty_document` | M/A/E | markets | appends a published document id to the contract |
| `sample_lot` | M/A/E | markets | derives + persists state-based identity, returns gates |
| `record_isolation` | M/A/E | markets | writes an isolation distance to field/lot identity |
| `get_specialty_terms` | `*` | markets | reads programme terms (all ids or one programme) |
| `settle_specialty_contract` | M/A/E | markets | gates + settles an inventory lot to cash |

## Probe (seed 1)

- `get_specialty_terms` → `OK` (terms read).
- `sign_specialty_contract { programmeId: 'ip_corn' }` → `OK`, `contractId: SPEC-0-1-ip_corn-1`.
- `file_specialty_document` valid id → `OK`, `filed: true`, `remaining: [...]`.
- `file_specialty_document` bogus id → `VALIDATION_ERROR`, `accepted: [...]`, `enablingTool: get_specialty_terms`.
- `sample_lot` → `OK`, gates returned and persisted.
- `record_isolation` → `OK`.
- `settle_specialty_contract` → `OK` / `MISSING_DOCUMENT` / `IDENTITY_GATES_FAILED` as expected.

## Findings

### TO-1 (Medium) — No read tool for signed contracts or document status

The tool set is write-biased: once a contract is signed, nothing in the public surface lists the contract, its filed documents, missing documents or delivery year. `get_specialty_terms` returns static programme terms only. See O-1.

- Fix: add a read-only `get_specialty_contract_status` (or a `get_marketing_contracts` slice) that returns contract id, programme, delivery year/day, documents filed/missing, and gate readiness without mutating state.

### TO-2 (Low) — `get_specialty_terms` with no id returns ids only

An agent must know the programme id to get documents; a call with no id returns only `{ programmes: [...] }`, not names/premiums/documents. There is no single read that gives the full term sheet for all programmes.

- Fix: include `name`, `premiumCentsPerBu`, `documents` in the list form, or document the per-id call.

### TO-3 (Low) — No cancel tool; `status: 'cancelled'` is unreachable

`SignedSpecialtyContract.status` admits `'cancelled'` and traps/docs mention cancelled contracts, but no tool or system writes that status. A signed specialty contract can only be superseded by settling; there is no public cancel path.

- Fix: add `cancel_specialty_contract` with a published penalty (or remove the dead state).

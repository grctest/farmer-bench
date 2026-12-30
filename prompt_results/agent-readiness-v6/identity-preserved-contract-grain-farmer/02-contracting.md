# Stage 2 — Contracting

**Verdict: Partially functional (source-verified).** Signing, document filing, duplicate-signing idempotence and published-document validation work. The contract is persisted and a deadline is published. Two gaps remain: settlement checks delivery day-of-year but not the contract's delivery year, and there is no read tool listing signed contracts or filed documents.

Evidence provenance: seed `static-audit-2026-12-28`, rulesetId `realism_v1`, opening scenario canonical default, 365-day horizon. No runtime probe.

## Evidence matrix

| Requirement | Anchor | Evidence | Result |
|---|---|---|---|
| Contract signing | `src/farmbench/tools/registry/markets-specialty.ts#sign_specialty_contract` (order 31.5, `M/A/E`) | builds `SignedSpecialtyContract`, persists via `withSignedContracts` | Pass |
| Delivery schedule | same handler | pushes `SPEC-DELIVERY-<contractId>` into `state.scheduled` | Pass (see F25-12) |
| Delivery day validation | same handler | `1..365` safe-integer check; non-numeric falls back to programme default 240 | Pass |
| Delivery slot validation | same handler | regex 1–32 chars; published slots enforced for florist | Pass |
| Duplicate signing | same handler | existing signed contract for programme returns `OK` + `alreadySigned: true` | Pass |
| Contract cap | same handler | 12 contracts then `RECORD_CAP_EXCEEDED` | Pass |
| Document filing | `file_specialty_document` (order 31.6, `M/A/E`) | only ids in `terms.documents`; idempotent repeat returns `filed: false` | Pass |
| Missing document recovery | `settle_specialty_contract` | `MISSING_DOCUMENT` with `missing` and `enablingTool: file_specialty_document` | Pass |
| Contract visibility | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (line 856) | `specialty:delivery:<contract.id>` with `settle_specialty_contract` | Partial — no list/status read |
| Forward family separation | `src/farmbench/tools/registry/markets.ts#sign_marketing_contract` | separate `state.market.contracts` records; specialty gates do not read them | Pass |
| Persisted-state invariant | `src/farmbench/engine/state/invariants-extra.ts` (line 3581) | unique ids, status enum, signed/delivery dates, documents/units | Pass |
| Delivery-window settlement gate | `markets-specialty.ts` (line 1127) | compares `state.clock.day` to `contract.deliveryDay` only | Fail (F25-08) |

## Trace

### `sign_specialty_contract` (`M/A/E`, domain `markets`)

- **Provider-visible schema:** `action`, `programme`, `programme_id`, `delivery_day`, `delivery_slot`, `slot`, `price_basis`, `quantity`, `contract_id`, `dry_run` (the handler also accepts `programmeId`; canonical keys are snake/camel-deduplicated).
- **Registration:** `markets-specialty.ts#specialtyMarketToolEntries`, order 31.5 (merged into `TOOL_REGISTRY` via `registry.ts`); domain `markets`; phase `M/A/E`; provider-visible; available in the opening state.
- **Handler behaviour:**
  - Programme resolution: caller `programmeId`/`programme`/`program`, else the first persisted `specialtyIdentity.programmeId` on inventory/fields, else `UNKNOWN_PROGRAMME` with `enablingTool: get_specialty_terms`.
  - Slot regex and (for florist) published-slot check.
  - `deliveryDay` 1..365; otherwise `terms.deliveryDay ?? DEFAULT_SPECIALTY_DELIVERY_DAY` (240). `deliveryYearIndex = deliveryDay >= clock.day ? yearIndex : yearIndex + 1`.
  - Duplicate `programmeId` with `status: 'signed'` returns the existing contract; capped at 12 (`MAX_SIGNED_SPECIALTY_CONTRACTS`).
  - Builds `SignedSpecialtyContract` with engine `premiumCentsPerBu`, `tolerancePct`, `unit`, `recurring`, optional `committedQuantity`; appends `SPEC-DELIVERY-<id>` scheduled delivery row.
- **Engine mutation:** `extendedSystems.signedSpecialtyContracts.contracts` and `state.scheduled`.
- **Night caller:** none (the row is later considered by `applyDeliveryWindowMisses`, which ignores it — see F25-09).
- **Observation:** `namedDeadlines` publishes `specialty:delivery:<id>` while `status: 'signed'` and `settledLotIds` is empty; severity high within 1 day / overdue, medium within 3 days.
- **Ledger/NAV:** no ledger posting; no NAV effect.
- **Invariants:** `invariants-extra.ts` validates ids/status/dates/documents/settledLotIds.
- **Exact symbols:** `sign_specialty_contract` handler, `specialtyProgrammeTerms`, `specialtyProgrammePremiumCentsPerBu`, `specialtyProgrammeUnit`, `specialtyProgrammeRecurring`, `withSignedContracts`.
- **Evidence class:** `source-verified`.

### `file_specialty_document` (`M/A/E`)

- **Schema:** generated keys include `contract_id`, `document`, `doc`, `documentId`, `action`.
- **Handler:** unknown contract → `UNKNOWN_CONTRACT` (`enablingTool: sign_specialty_contract`); document not in `terms.documents` → `VALIDATION_ERROR` with `accepted` and `enablingTool: get_specialty_terms`; duplicate → `OK`, `filed: false`; otherwise appends to `contract.documents` and reports `remaining`.
- **Mutation:** contract records only. **Night/ledger/NAV:** none.
- **Evidence class:** `source-verified`.

### Delivery-window check inside `settle_specialty_contract`

- **Code:** `if (contract !== undefined && contract.deliveryDay !== undefined) { if (state.clock.day < contract.deliveryDay) return DELIVERY_WINDOW_NOT_OPEN; }`
- **Problem (F25-08):** it never compares `state.clock.yearIndex` with `contract.deliveryYearIndex`. A contract signed on day 300 with `deliveryDay: 240` stores `deliveryYearIndex = 1`, yet is settleable immediately on day 300+ because `300 >= 240`. Conversely, a contract signed on day 100 with day 240 cannot settle on day 300 of the *next* year until day 240 of that year, even though its delivery year has passed.
- **Evidence class:** `source-verified`.

### Contract visibility

- The only thing read back is the deadline from `namedDeadlines` (and the duplicate-scheduled `scheduled:SPEC-DELIVERY-...` row, which has no enabling tool). There is no `get_specialty_contracts` read, so an agent cannot confirm `documents` or `settledLotIds` except by re-invoking `sign_specialty_contract` (which returns `alreadySigned` but no filed-document list).
- **Evidence class:** `source-verified`.

## Findings identified in this stage

- F25-08 (Medium) — delivery window ignores `deliveryYearIndex`.
- F25-12 (Low) — `SPEC-DELIVERY-*` scheduled row is never removed at settlement and produces an extra tool-less deadline.
- F25-16 (Low) — no contract cancellation tool; `cancelled` is type-only.
- Contract-list visibility gap (Low; noted above, not separately numbered to avoid inflating the ledger).


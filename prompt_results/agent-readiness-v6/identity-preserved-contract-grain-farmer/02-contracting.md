# Stage 2 — Contracting

**Run context:** seed = not re-probed; rulesetId = not re-probed; opening scenario id = not re-probed; horizon = 365 days. Source-only audit; no runtime claim.

**Stage verdict: Fully functional.** `sign_specialty_contract`, `file_specialty_document`, and `get_specialty_terms` create a real persisted contract with a delivery schedule; `sign_marketing_contract` remains a separate forward family. Duplicate signing, delivery-slot/day validation and missing-document recovery are implemented and fail closed.

## Evidence matrix

| Claim | Class | Source evidence | Gate |
|---|---|---|---|
| One registry entry each, markets domain, `M/A/E` | source-verified | `markets-specialty.ts:365-552` (`sign_specialty_contract`, order 31.5), `:554-617` (`file_specialty_document`, order 31.6), `:759-803` (`get_specialty_terms`, order 32) | Exposed |
| Provider schema admits all handler args/aliases | committed-artifact | `input-schema-fallbacks.json` `tools.sign_specialty_contract` = `['action','contractId','contract_id','deliveryDay','deliverySlot','delivery_day','delivery_slot','priceBasis','price_basis','programmeId','programme_id','slot']` (+ COMMON `quantity`); `tools.get_specialty_terms` includes `programmeId`/`programme`; `file_specialty_document` aliases `document`/`doc`/`documentId` added by `REQUIRED_TOOL_ARGS` (`registry.ts:547-550`, `withRequiredArgs:738-785`) | Exposed |
| No `available`/`prerequisite` gate from opening state | source-verified | registry literals have no availability predicate; `availableToolsForState` (`registry.ts:1054-1088`) admits them | Reachable |
| Duplicate signing is idempotent | source-verified | `markets-specialty.ts:464-480`: finds existing signed contract for programme, returns `OK` + `alreadySigned: true` without write | Executed / Effective |
| Delivery day 1..365 and slot format validated | source-verified | `markets-specialty.ts:410-459` (slot regex, published-slot check for florist, `deliveryDay` safe-integer 1..365) | Executed |
| Files only published document ids | source-verified | `markets-specialty.ts:578-590`: `terms.documents.includes(document)` else `VALIDATION_ERROR` with `accepted` list; duplicates idempotent (`:591-597`) | Executed |
| Contract + delivery schedule persisted | source-verified | `markets-specialty.ts:488-536`: `SignedSpecialtyContract` with `deliveryDay`, `deliveryYearIndex`, `documents: []`, `settledLotIds: []`, `premiumCentsPerBu` from programme terms; appends a `SPEC-DELIVERY-<id>` scheduled item | Effective / Durable |
| Contract visible to agent | source-verified | Sign result returns `contractId`; file result returns `remaining` docs; `namedDeadlines` (`observe-alerts.ts:655-672`) publishes `specialty:delivery:<id>` with `settle_specialty_contract`. No dedicated signed-contract read tool exists, but action results and the deadline wall disclose the contract. | Observable |
| Invariant on contract seam | source-verified | `src/farmbench/engine/state/invariants-extra.ts:3278-3289` rejects duplicate contract ids | Settled |
| Forward family is separate | source-verified | `sign_marketing_contract` is registered in `src/farmbench/tools/registry/markets.ts` and settles via `marketing-contracts.ts#signForwardContract`/`#settleDueForwardContracts`; not a substitute for identity gates | Effective |

## Complete trace

- **Public tool/action + schema.** `sign_specialty_contract` (markets, action `sign_specialty_contract`, `M/A/E`, order 31.5); `file_specialty_document` (action `file_specialty_document`, `M/A/E`, order 31.6); `get_specialty_terms` (`'*'`). Handlers read `programmeId`/`programme`, `deliverySlot`/`slot`, `quantity`, `deliveryDay`, `priceBasis`, `contractId`/`contract_id`, `document`/`doc`/`documentId`; all admitted by generated or required-alternative schemas.
- **Registration/availability.** Spread into `TOOL_REGISTRY` at `registry.ts:171` via `specialtyMarketToolEntries`; no shadow registration (frozen `TOOL_BY_NAME` throws on duplicates). No domain prerequisite.
- **Handler → engine mutation.** `sign_specialty_contract` resolves `knownProgramme(caller)` or a persisted field/lot programme, validates slot/day, and writes the contract seam via `withSignedContracts`; it also appends one `kind:'delivery'` scheduled row. `file_specialty_document` patches `contract.documents`. Neither posts cash at signing (no premium can be claimed before a real lot settles).
- **Scheduler/Night caller.** The scheduled delivery row is read by `namedDeadlines` for the deadline wall. Night handling of that row is **defective** — see F25-03 in `findings-and-fixes.md` (the row carries no `quantity`, so `applyDeliveryWindowMisses` skips it).
- **Persisted state/invariants.** `extendedSystems.signedSpecialtyContracts.contracts` bounded by `MAX_SIGNED_SPECIALTY_CONTRACTS = 12` (`markets-specialty.ts:84`); id `SPEC-<year>-<day>-<programme>-<n>`; duplicate-id invariant in `invariants-extra.ts`.
- **Observation/alert.** Deadline wall (`namedDeadlines`), plus result data. Recovery hints: `UNKNOWN_PROGRAMME → get_specialty_terms`, `UNKNOWN_CONTRACT → sign_specialty_contract`, `MISSING_DOCUMENT → file_specialty_document` (`:1028`).
- **Ledger/NAV.** No cash at signing/filing; value is recognised only at settlement (`postSpecialtySettlement`). Scoring does not count signed contracts as assets (`grep signedSpecialtyContracts in scoring.ts` = 0 matches), so no phantom NAV.
- **Exact source symbols.** `specialtyMarketToolEntries`, `knownProgramme`, `specialtyProgrammeTerms`, `withSignedContracts`, `SpecialtyDeadline`, `applyDeliveryWindowMisses`, `assertStateInvariants`.

**Guard paths.** Unknown programme → `UNKNOWN_PROGRAMME` (state unchanged); invalid slot/day → `VALIDATION_ERROR`; programme cap → `RECORD_CAP_EXCEEDED`; unknown contract → `UNKNOWN_CONTRACT`; non-published/duplicate document → `VALIDATION_ERROR`/idempotent `OK`. All non-destructive and specific.

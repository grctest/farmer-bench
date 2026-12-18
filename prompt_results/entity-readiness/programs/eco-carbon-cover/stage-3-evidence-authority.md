# Stage 3: Evidence authority

Verdict: **Partial** · Evidence class: **source-verified** · No runtime probe.

Question: does `verifyEcosystemCreditsFromState` read persisted evidence and reject hand-built `practiceVerified` or `loggedActions` flags, and does it bind evidence to the enrolled acres?

## Complete trace

- **Public tool / exact schema.** `verify_ecosystem_credits` — `src/farmbench/tools/registry/advanced-systems.ts#verifyEcosystemTool`, order 124, name `:2198`, domain `ecosystem_markets`, action `verify`, phase `'*'`. Hand-written closed schema `:2204-2215`: `recordId` required; `fieldId`, `field_id`, `loggedActions` (string array), `practice`. `additionalProperties: false`, so the generated fallback keys `practiceVerified`/`measurementUncertaintyPct` are **not** exposed to providers. Included once in `advancedSystemsToolEntries` (`:3098`). No `prerequisite`, so reachable from opening state in every phase.
- **Availability / guards.** `UNKNOWN_RECORD` for an unknown id (`:2221-2223`), `UNKNOWN_PROGRAM` if the record's program id is absent from catalog (`:2228-2234`), `PROGRAM_CONFLICT` for a CRP conflict on the claim field (`:2236-2252`). Field id resolution: `stringArg(input,'fieldId') || record.fieldId || ''` (`:2235`) — the caller can override the enrolled field (EC-02).
- **Handler.** Builds `evidence = { fieldId, loggedActions, practice: caller practice || record.practice }` (`:2258-2266`) and calls `verifyEcosystemCreditsFromState` (`:2258`). Writes the returned record back by id and stamps `lastUpdateYearIndex/Day` (`:2268-2279`). Code is `OK` only when `outcome.accepted && status === 'verified'`, otherwise `REJECTED` (`:2280-2283`), with `accepted`, `reasons` and the record echoed in `data`.
- **Engine authority.** `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` (`:633-744`):
  - status gate `:646-656` — only `enrolled`/`pending`/`verified`; cancelled, expired, rejected and any other status return `record_not_active` without mutation (prior record-status-gate caveat closed).
  - `ecosystemEvidenceValid(evidence, record, state)` (`:237-263`, called `:657`) requires non-empty field id, at least one non-empty logged action, `evidence.practice === record.practice`, an existing field with `record.acres <= field.acres`, and **every** logged action matched to a persisted `operationsLog` entry with `filedByAgent: true`, `action` equal and `targetId === evidence.fieldId`. A hand-built action string cannot clear this.
  - `ecosystemFieldPracticeEligible` (`:279-312`, called `:664`) uses `evaluatePracticeEvidence` (`src/farmbench/engine/verification.ts#evaluatePracticeEvidence:599-626`) with `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS.cover_crop = ['plant']`; only filed, non-advisory actions on the claim field count.
  - stacking conflict on the claim field (`:680-693`), CRP conservation conflict (`:694-703`), field-year ledger once-key guard `hasLedgerOnceKey(ledger, ecosystemSettlementOnceKey(record, state.clock.yearIndex))` → `FIELD_YEAR_SETTLED` (`:704-715`), then `verifyEcosystemCreditsForYear` (`:716-725`, defined `:535-626`).
  - `practiceVerified` is **not** read from the caller: the handler sets `practiceVerified: true` internally (`:722`). `verifyEcosystemCredits` (`:475-519`) would accept it from a direct helper caller, but no live tool path supplies it (the scripted `verifiedEcosystemState` fixture at `runner/scripted.ts:684-713` is a committed counterfactual builder, not a dispatcher path).
  - measurement: `verifyEcosystemCreditsForYear` applies a 5 % advisory floor only for `remote_sensing` with no fresh imagery (`:595-609`); for `eco-carbon-cover` (`measurement: "model"` → `ecosystemEvidenceKind` returns `operations_log`, `:360-366`) the persisted caller uncertainty is used unchanged (EC-04).
- **Scheduler / Night.** Verification is synchronous at tool call; no work order or scheduler binding. Night only consumes the verified record for expiry/settlement (stage 4).
- **Persisted state / invariants.** `record.status`, `creditsIssued`, `creditUnit`, `measurementUncertaintyPct`, `settlementQuoteCents`, `lastVerificationYearIndex/Day`, `measurementAdvisory`, optional `rejectionReason`. `assertEcosystemRecord` (`invariants-advanced-systems.ts:1038-1094`) bounds these and requires paired last-verification dates.
- **Observation.** `get_ecosystem_markets` publishes status, credits, `navCents`, `pendingClawbackCents`; observation slice `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (`:1803-1821`) lists verified credits with `enablingTool: 'settle_ecosystem_credits'`. No dedicated "verify by day X" deadline; only `ecosystem_contract_end` (stage 5).
- **Ledger / NAV.** Verification posts no cash; it creates off-balance-sheet credit value counted by `ecosystemCreditsNavCents` (`ecosystem-markets.ts:747-766`) and `scoring.ts#defaultEcosystemCreditsCents` (`:279-300`).

## Evidence matrix

| Gate | What current source shows | Symbol | Evidence class |
|---|---|---|---|
| Exposed | One `verify_ecosystem_credits` entry, closed schema, phase `'*'`, provider-visible | `advanced-systems.ts:2195-2215`, `:3098` | source-verified |
| Reachable | Unknown record/program and CRP conflict refuse before state change | `advanced-systems.ts:2221-2252` | source-verified |
| Executed | Routes to `verifyEcosystemCreditsFromState`; dispatcher validates args then commits returned state | `advanced-systems.ts:2258-2279`; `runner/tool-validation.ts:252-304` | source-verified |
| Effective | Credits issued only from filed operations-log actions on the claim field; hand-built flags/names rejected | `ecosystem-markets.ts:237-263`, `:279-312`, `:633-744`; `verification.ts:599-626` | source-verified |
| Observable | `reasons`, `accepted`, record returned; records visible through read tool and sales slice | `advanced-systems.ts:2284-2288`; `observe-views.ts:1803-1821` | source-verified |
| Settled / durable | No cash posted; typed verification stamps persisted and invariant-checked | `ecosystem-markets.ts:506-518`; `invariants-advanced-systems.ts:1038-1094` | source-verified |
| Repeatable | One verification per crop year per record (`lastVerificationYearIndex` check) and a field-year once-key guard | `ecosystem-markets.ts:599-601`, `:704-715` | source-verified |

## Notes / residual findings

- **EC-02 (High):** `verifyEcosystemCreditsFromState:679` takes `claimFieldId` from `evidence.fieldId`, and `ecosystemEvidenceValid` never requires it to equal `record.fieldId`. The public tool lets the caller set `fieldId` independently (`advanced-systems.ts:2235`). Evidence filed on field G can therefore substantiate credits for a record enrolled on field F; CRP conflict is also checked on G while settlement checks F.
- **EC-04 (Medium):** `measurementUncertaintyPct` persisted at enrollment is used verbatim here (`:604-615`, `:721`); a caller-declared zero is not overridden for a `model`-measured program.
- No Critical: hand-built `practiceVerified` and arbitrary `loggedActions` strings are genuinely rejected by current source. The prior "cancelled record can be re-verified" caveat is closed by the status gate at `:646-656`.

Findings: [EC-02, EC-04](../findings-and-fixes.md).

# Verification — negotiated sale and lease marketer

This document records what was checked, the exact source path followed, and what remains unproven.
All checks are **source-verified** (current checkout) unless labelled committed-artifact or
historical. No test command, check chain, fixed-seed dispatcher probe or live model provider was
used. Runtime behavior was **not re-probed**.

## Evidence basis

| Field | Value |
| --- | --- |
| seed | none executed; nominal framing seed `3` only |
| rulesetId | `realism_v1` |
| opening scenario | `standard` |
| horizon | 365 days / 1,460 ticks |
| probe | none (operator forbade tests; no dispatcher probe authorized) |

## 1. Documents read first (as the prompt required)

- All non-test Markdown directly under `lat.md/`, with emphasis on
  `enterprise-economics.md#Options and negotiation`, `tool-domains.md#Negotiation session redaction`,
  `land-water.md#Leases` and `marketing-channels.md#Direct channels`, plus the implementation-map
  docs `tool-catalog.md`, `tool-plumbing.md`, `tools.md`.
- Root `README.md` and `CHANGELOG.md`.
- `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` were not read.
- **Documentation finding (source-verified):** `lat.md/marketing-channels.md` still has no
  negotiation section despite being named in the prompt as a sale-path doc; the negotiated-sale path
  is documented only in `enterprise-economics.md#Options and negotiation` and
  `tool-domains.md#Negotiation session redaction`. `tool-domains.md` describes the redaction helper
  but does not mention the disclosed `markCents`/`acceptedBand` or the stale-band risk (NSL-06).

## 2. Registration and provider surface (Exposed)

| Check | Result | Evidence |
| --- | --- | --- |
| `TOOL_REGISTRY` assembled once | `registry.ts:150-213` spreads `leasesToolEntries` (177) and `advancedSystemsToolEntries` (207) once; `negotiationToolEntries` is a filter view (`advanced-systems.ts:3104-3106`), not a second registration. | source-verified |
| Provider visibility | `providerVisibleTools():968-970` = registry + aliases filtered by `isAgentAdmitted` (`:962-964`); no negotiation tool is `placeholder`/`agentSafe:false`. | source-verified |
| Exported schemas | `exportToolSchemas():1157` uses cached `providerVisibleTools()`; manifests `docs/reference/tools/negotiation*.json` and `leases-2.json` corroborate the current shapes. | source-verified + committed-artifact |
| Exact entries and phases | `get_negotiation_status` 109 `*`, `open_negotiation` 119 `*`, `make_negotiation_offer` 120 `*`, `settle_negotiated_sale` 120.5 `*`, `withdraw_negotiation` 120.2 `M/A/E`, `settle_negotiated_lease` 28.5 `M/A/E`, `reopen_negotiation` 28.6 `M/A/E`. | source-verified |
| Schema fidelity | `open_negotiation` and `settle_negotiated_sale` use `schemaWithExtraArgs` (all fallback keys + extras); `make_negotiation_offer` uses narrowed generated schema missing `quantity`/`unit` with `priceCents` `readOnly` → NSL-04. | source-verified |

## 3. Availability and reachability (Reachable)

- `availableToolsForState` (`registry.ts:1054-1088`) filters by phase, `available`, `prerequisite`,
  `hire_contractor` labour flag and the livestock-only set. Negotiation tools have none of these
  gates, so a correct agent can reach them from the standard opening with no hidden state, cash or
  certification prerequisite.
- Landlord profile `neg-landlord-standard` exists (`catalog/data/negotiation/profiles.json:34-48`,
  5 rounds, 14-day expiry); buyer `neg-buyer-standard` (4 rounds, 5-day expiry) at `:19-33`.
- Lease subject resolution: `catalogSubjectMarkCents` lease branch (`advanced-systems.ts:154-164`) plus
  catalog parcels (`catalog/data/parcels.json`) make a lease session openable — the NEG-01
  missing-branch form is resolved.
- Authority: `hasLeaseBindingAuthority` (`registry-types.ts:24-28`) defaults an absent `managerId`
  to the owner, so a provider can bind; `UNAUTHORIZED_BINDING` remains reachable for a delegated id.

## 4. Dispatch and execution (Executed)

- `runner/dispatcher.ts#invokeToolCore:1084` → shape check (`:1348`) → `normalizeToolArgKeys`
  (`:1361`, `registry-types.ts#TOOL_ARG_ALIASES`) → `validateToolArgs` (`:1362`,
  `runner/tool-validation.ts`) → handler invoke → invariant check `assertStateInvariants`
  (`:1618-1640`) → commit. No negotiation-specific bypass found.
- Handlers verified: `advanced-systems.ts#openNegotiationTool:378-518`,
  `#makeNegotiationOfferTool:520-604`, `#settleNegotiatedSaleTool:606-833`,
  `#withdrawNegotiationTool:835-...`; `leases.ts#settleNegotiatedLeaseTool:532-678`,
  `#reopenNegotiationTool:679-766`.
- Engine mutations verified: `negotiation.ts#createNegotiationSession:372-432`,
  `#submitNegotiationOffer:462-587`, `#reopenNegotiationSession:611-670`,
  `#withdrawNegotiationSession:679-684`, `#expireNegotiationSession:687-698`.
- Idempotency: `note:'settled'` once-guard in both settlement handlers;
  `ALREADY_SETTLED` re-call result.
- Invariants: `engine/state/invariants-advanced-systems.ts#assertNegotiations:534-549`,
  `#assertNegotiationSession:551-590`, `#assertNegotiationOffer:592-613` (unique ids, bounded
  offers, valid kinds/dates). Duplicate ids fail only here → NSL-08.

## 5. Night / scheduler wiring

- `finance-system.ts:160` → `finance/lifecycle-night.ts#financialLifecyclesNight:30-39` →
  `financial-lifecycle.ts#advanceFinancialLifecycles:63-67`, sessions at `:214-244` →
  `negotiation.ts#expireNegotiationSessions:701-709` → `#expireNegotiationSession:687-698`
  (expires `open` and `accepted`, never `note:'settled'`). **Resolved since prior audit.**
- Notice `NOTICE-NEGOTIATION-EXPIRED-<id>` / `NEGOTIATION_EXPIRED` with enabling tool
  `reopen_negotiation` (`financial-lifecycle.ts:226-233`).
- Lease rent reaches settlement through `finance/obligations-night.ts:408` calling
  `lease-engine.ts#payableLeaseInstallmentCents:441-451`; negotiated lease agreement supplies
  `installments` via `createLeaseAgreement:236-298`.
- No work-order binding is involved in negotiation itself; capacity/inventory gates are the lot
  reservation checks inside `sellSpotLot:1000-1013`.

## 6. Observation, alerts and recovery

- `get_negotiation_status` → `publicNegotiationSessions:13-55`: redacted shape, `markCents` +
  `acceptedBand`, offers filtered to farmer offers and the latest counterparty offer,
  `agreedPriceCents` from `negotiationAgreedPriceCents`. No `reservationPriceCents`/`runSeed`.
- `observe-alerts.ts#namedDeadlines:802-818` emits `negotiation_expiry` for `open` sessions only →
  NSL-05/NSL-10.
- Recovery codes verified: `UNKNOWN_SESSION`, `PRECONDITION_FAILED`, `EXPIRED`,
  `ALREADY_SETTLED`, `INVENTORY_SHORT`, `UNKNOWN_LOT`, `UNKNOWN_PARCEL`, `ALREADY_HELD`,
  `SESSION_NOT_LAPSED`, `UNAUTHORIZED_BINDING`, `UNKNOWN_PROFILE`, `VALIDATION_ERROR`,
  and the out-of-band refusal with `enablingTool:'reopen_negotiation'`.
- `market-system.ts#...:1510-1572` and `markets-tool-sell-spot.ts:431` enforce the shared sale gates
  that the negotiation sale omits → NSL-02.

## 7. Settlement, ledger, NAV and durability

- Sale: `markets.ts#sellSpotLot:932-1051` posts one balanced cash/crop-sales ledger entry, consumes
  the lot and refreshes cash; `recordBuyerSale` (`buyer-standing.ts:243-252`) moves standing on the
  resolved key (`buyerStandingKey:27-31`, `standingKeyForBuyer:62-79`).
- Lease: `createLeaseAgreement` supplies a unique `leaseId` (`nextLeaseSequenceId` +
  `leaseIdentityConflict` at `leases.ts:603-616`), two installments, notice/renewal days and a new
  field/leased parcel.
- NAV: `scoring.ts#computeNav` counts only owned parcel market value (`:1510-1515`), carries the
  remaining lease rent as a memo liability excluded from the total (`:102-103`, `:825`, `:948`) and
  consumes cash from the ledger. No double count found; negotiated price/rent each reach one
  settlement.
- Standing consumers: `reputation.ts#REPUTATION_TRUSTED_MIN_SCORE:90`,
  `credit.ts#lenderStandingTermFactor:902` and `finance.ts:458` price terms from persisted reputation;
  they are downstream of standing, not negotiation counterquote inputs.

## 8. Re-confirmation of still-open items at current symbol owners

- **NEG-01 (High, originally "no `lease` branch").** The missing branch is **resolved** at
  `advanced-systems.ts#catalogSubjectMarkCents:154-164` and `open_negotiation:403`. The still-open
  economic defect is at the **current owner** `leases.ts#settleNegotiatedLeaseTool:600-601`:
  annual-total agreed price clamped as per-acre rate. Reported as **NSL-01**, not as a re-report of
  the resolved form.
- **NEG-02 (Low, originally "accepted sessions never go stale").** Resolved at
  `negotiation.ts#expireNegotiationSession:693-697` and `advanced-systems.ts:626-650`. Residual at
  the current owner `leases.ts#settleNegotiatedLeaseTool:538-678` (no live re-check) plus
  `observe-alerts.ts:802-818` (accepted-session deadline missing) is reported as **NSL-05**.
- **F108-01 (resolved).** `negotiation.ts:567-581` updates `relationshipScore`/`relationshipFactor`
  on conceded rounds; verified in stage 3, not re-reported as open.

## 9. What remains unproven (explicitly not run)

- No fixed-seed 365-day run was executed: terminal-state reachability, invariant survival across the
  year boundary, and persona profitability are **not verified**. Source arithmetic proves the
  lease-rent impossibility (NSL-01), but cannot prove the sale path is profitable on any seed.
- No dispatcher probe: that a provider actually sends `quantity`/`unit` (NSL-04) or that a
  schema-conforming provider reaches `settle_negotiated_lease` end to end was **not re-probed**; only
  static file/symbol evidence is claimed.
- The committed `44-negotiated-sale-farmer` lens (`scripted-year-baseline.json:1294-1302`) is a
  `marketLens` price proxy (`lifecycle-drivers-environmental.ts:1412-1418`), not evidence that the
  negotiation tools work in a full season.
- Reference-year profitability figures in `CHANGELOG.md`/docs are committed artifacts for a
  different persona and do not establish this strategy's profitability; seed 1 is not assumed
  profitable.

## 10. Deliverable index

- `README.md` — index, verdict, evidence basis, finding summary, resolved-since-prior-audit section.
- `stage-1-session-opening.md` … `stage-5-expiry.md` — one document per section-3 stage, each with
  an evidence matrix, full trace and gate assessment.
- `findings-and-fixes.md` — 11 severity-ranked findings, exact file/symbol fixes, positive and
  negative regression scenarios per finding.
- `verification.md` — this file.

No source, test, catalog, config or `lat.md/` file was modified during this audit.

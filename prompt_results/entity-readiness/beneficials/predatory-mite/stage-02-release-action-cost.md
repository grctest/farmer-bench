# Stage 2 — Release action and cost

**Stage verdict: Partially functional (source-verified; runtime not re-probed).**
The charge, date, target and cap gates are correct; the input-lot decrement
leaves the lot's `valueCents` unchanged, so scored inventory NAV overstates the
consumed lot (P-01). The per-acre band also stacks on a per-`each` lot purchase
(P-04).

## Audited entity and scenario

`predatory_mite` on a 40-acre soybean field (opening `F-001` in
`buildStartingState(catalog)`), seed `predatory-mite-audit-2026`, ruleset
`realism_v1`, horizon 365 days.

## Cost and mutation trace

1. **Tool entry.** `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`
   — `release_beneficials` at order 24.6, phase `M/A/E`, one registration
   (verified: no second `name: 'release_beneficials'` in `src/`). Required
   alternatives `fieldId|field_id` and `beneficialId|beneficial_id`
   (`src/farmbench/tools/registry.ts:578`). `lot_id`/`lotId` is admitted by the
   generated schema (`COMMON_TOOL_ARG_KEYS`) and mirrored by
   `TOOL_ARG_ALIASES` (`beneficial_id → beneficialId`, `lot_id → lotId`).
2. **Handler guard.** `field-work.ts:1889-1910`: `isBeneficialId` →
   `UNKNOWN_PRODUCT`; `beneficialReleasedToday(field, beneficialId, clock)` →
   `PRECONDITION_FAILED` with `data.code = 'DUPLICATE_RELEASE'` before any
   charge. Both run on the unmodified state.
3. **Engine mutation.** `src/farmbench/engine/beneficials.ts#releaseBeneficials`
   (line 129):
   - `field` lookup → `UNKNOWN_FIELD`;
   - no active crop stand → `NO_ACTIVE_CROP`;
   - `beneficialTargetsCrop(beneficialId, cropId)` → `INCOMPATIBLE_BENEFICIAL`;
   - active count from `isActiveBeneficialRelease` ≥
     `MAX_BENEFICIAL_RELEASES_PER_FIELD` (6) → `RECORD_CAP_EXCEEDED`;
   - optional lot: first inventory row with
     `productId === beneficialInputProductId(beneficialId)` (and matching
     `options.lotId` when supplied); missing/zero-quantity exact lot →
     `INSUFFICIENT_INVENTORY`;
   - `costCents = Math.max(1, Math.round(field.acres * profile.costCentsPerAcre))`
     → for a 40-acre field, `Math.round(40 * 2000) = 80,000¢` ($800);
   - `state.finance.cashCents < costCents` → `INSUFFICIENT_FUNDS`;
   - ledger: `postLedgerEntry` debit `crop_protection` / credit `cash` by
     `costCents`; `cashCents` refreshed through `accountBalanceCents(ledger, 'cash')`;
   - release record: `id = uniqueBeneficialReleaseId(all fields' releases)`
     (`BEN-*`); `releasedYearIndex`, `releasedDay`, `untilDay = min(365, day +
     27)`, optional `consumedLotId`;
   - `fields[fieldIndex] = { ...field, beneficials: [...active, release] }`;
   - `inventory = consumeBeneficialLot(state.inventory, lotIndex, lot)` (line 221):
     `quantity = Math.max(0, lot.quantity - 1)` — **`valueCents` untouched** (P-01).
4. **Success payload.** `field-work.ts:1924-1945` returns `fieldId`,
   `beneficialId`, `costCents`, `priceBasis: 'per_acre'`, `acres`,
   `releaseId`, `lotId`, `provenanceId`, and `suppression`
   (`cropRelevantBeneficialSuppression` over the profile's target ids).
5. **No partial write on refusal.** Every early return is `{ state, code }`
   with the original state; the ledger/inventory/fields are only rebuilt after
   all gates pass (verified by reading `releaseBeneficials` end to end).

## Acceptance checks

| Requirement | Source result |
|---|---|
| Charges the per-acre band (2,000¢ × field acres) | yes — `Math.round(field.acres * 2000)`; 40 ac → 80,000¢ |
| Decrements a matching persisted input lot when available | quantity yes; `valueCents` no (P-01) |
| Writes a dated release with target + 28-day window | yes — `releasedYearIndex/releasedDay/untilDay`; target is profile-derived (`two_spotted_spider_mite`, not stored on the record) |
| Enforces the six-release cap | yes — active-only count (`isActiveBeneficialRelease`) |
| Rejected release posts no cash or inventory | yes — all gates precede ledger/inventory mutation |

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| `release_beneficials` is registered exactly once at order 24.6, phase `M/A/E` | `source-verified` | `src/farmbench/tools/registry/field-work.ts:1876` |
| Required arg alternatives exist | `source-verified` | `src/farmbench/tools/registry.ts:578` |
| Handler guards unknown product and same-day duplicate before charging | `source-verified` | `field-work.ts:1889-1910` |
| Cost = `round(acres * costCentsPerAcre)` (2,000¢/ac) | `source-verified` | `src/farmbench/engine/beneficials.ts:168-171` |
| Ledger posts debit `crop_protection` / credit `cash` | `source-verified` | `beneficials.ts:186-198` |
| Cash refreshed from ledger balance | `source-verified` | `beneficials.ts:212-215` |
| Release id is globally unique across fields | `source-verified` | `src/farmbench/core/ids.ts#uniqueBeneficialReleaseId` (395) called with all fields' releases (`beneficials.ts:175-180`) |
| 28-day window and year clamp | `source-verified` | `beneficials.ts:183` |
| Active-only six-release cap | `source-verified` | `beneficials.ts:148-154`, `75-84` |
| Lot consumed by quantity only; value not reduced | `source-verified` | `beneficials.ts:221-230` |
| NAV sums the lot's `valueCents` (total lot value) | `source-verified` | `src/farmbench/engine/scoring.ts#collectRawSums` (851-855); `input-market.ts:1107` |
| Committed schema artifact shows snake_case aliases + required clauses | `committed-artifact` | `docs/reference/tools/field-work-14.json` |
| Committed tests cover cost/acre derivation and the 6-release cap | `committed-artifact` | `tests/beneficial-release.test.ts`, `tests/unit/biofixes-beneficials.test.ts` |

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | `release_beneficials` / `release_beneficials` (order 24.6) |
| Exact schema | `fieldId`/`field_id` and `beneficialId`/`beneficial_id` required alternatives; `lotId`/`lot_id` optional; `additionalProperties: false` on the provider schema (`docs/reference/tools/field-work-14.json`, `registry.ts:578`) |
| Registration / availability | unique `TOOL_REGISTRY` entry; provider-visible; no domain prerequisite; `M/A/E` phase; `availableToolsForState` returns it in morning/afternoon/evening |
| Handler | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`release_beneficials`) |
| Engine mutation | `src/farmbench/engine/beneficials.ts#releaseBeneficials` |
| Scheduler / Night caller | none (synchronous action) |
| Persisted state / invariants | `field.beneficials`, `state.inventory`, `state.ledger`, `state.finance.cashCents`; `assertCropAnimalCareState` + `assertHistoryAndGradedLots` (quantity ≥ 0) |
| Observation / alert | `activeBeneficialReleaseView`, `beneficialCapSummary`, `beneficialExpiryAlerts` |
| Ledger / NAV settlement | debit `crop_protection`, credit `cash`; inventory value should drop but does not (P-01) |
| Evidence class | `source-verified` |

## Findings raised here

- **P-01 (High)** — lot decrement leaves `valueCents` stale → NAV inflation.
- **P-04 (Low)** — per-acre band + per-`each` lot double charge.
- **P-05 (Low)** — truncated window not reported in the result.

See `findings-and-fixes.md` for exact fixes and regression scenarios.

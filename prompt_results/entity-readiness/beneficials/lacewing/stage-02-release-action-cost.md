# Stage 2 — Release action and cost

**Verdict: Functional (source-verified); two lot-path defects found (LW-01,
LW-02) and one pricing drift (LW-04).**

## Audited entity and scenario

`release_beneficials` with `beneficialId: 'lacewing'` on a soybean or corn
field; seed `lacewing-audit-2026`, ruleset `realism_v1`, opening `standard`,
horizon 365 days. Runtime not re-probed.

## Trace

| Trace item | Value |
|---|---|
| Public tool / action | `release_beneficials` (`action: 'release_beneficials'`), `domain: 'field_work'`, `phase: 'M/A/E'`, order 24.6 |
| Exact schema | required alternatives `fieldId`/`field_id` and `beneficialId`/`beneficial_id` (`src/farmbench/tools/registry.ts:578-581`); generated from `input-schema-fallbacks.json['tools']['release_beneficials']` = `['action','beneficialId','beneficial_id','fieldId','field_id','lotId','lot_id']`, closed and alias-expanded |
| Registration / availability | one entry in `TOOL_REGISTRY` (imported via `fieldWorkToolEntries`, `registry.ts:154`); no `agentSafe:false`, no `placeholder`; no `prerequisite`/`available` predicate → admitted by `isAgentAdmitted` and phase-gated to morning/afternoon/evening |
| Handler | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (line 1876) |
| Engine mutation | `src/farmbench/engine/beneficials.ts#releaseBeneficials` (line 129): validates, charges, appends the release, consumes a lot, and returns the new state |
| Scheduler / Night caller | none — the release is synchronous state mutation; the quality effect is read by the agronomy Night settlement (stage 3) |
| Persisted state / invariants | `FieldState.beneficials: BeneficialRelease[]`; `BeneficialRelease.consumedLotId`; ledger + `finance.cashCents`; `state.inventory`; invariant `invariants-extra.ts:537` |
| Observation / alert | success payload returns `costCents`, `priceBasis: 'per_acre'`, `acres`, `releaseId`, `lotId`, `provenanceId`, `suppression`; `activeBeneficialReleaseView` in `scout_field`/observation |
| Ledger / NAV settlement | `postLedgerEntry` debit `crop_protection` (expense) / credit `cash`; `finance.cashCents = accountBalanceCents(ledger, 'cash')`; inventory lot quantity −1 (value left untouched — LW-01) |
| Evidence class | `source-verified` |

## Handler behaviour (lines 1876–1950)

1. `isBeneficialId(beneficialId)` → `UNKNOWN_PRODUCT` if not published.
2. Same-day duplicate: `beneficialReleasedToday(field, beneficialId, clock)`
   → `PRECONDITION_FAILED` with `data.code: 'DUPLICATE_RELEASE'`.
3. `releaseBeneficials(state, fieldId, beneficialId, clock, {lotId?})`.
4. Success returns state plus `costCents`, `priceBasis: 'per_acre'`, `acres`,
   `releaseId`, `lotId`, `provenanceId`, `suppression`.

## Engine behaviour (`beneficials.ts#releaseBeneficials`, lines 129–205)

| Gate / effect | Source | Result |
|---|---|---|
| Field exists | `state.fields.findIndex` | `UNKNOWN_FIELD` |
| Crop present | `options.cropId ?? field.cropStand?.cropId` | `NO_ACTIVE_CROP` |
| Crop hosts a target guild | `beneficialTargetsCrop` → `cropRelevantPestIds` | `INCOMPATIBLE_BENEFICIAL` before any write |
| Six-active cap | `active.length >= MAX_BENEFICIAL_RELEASES_PER_FIELD` | `RECORD_CAP_EXCEEDED` before any write |
| Explicit lot exists | `findIndex(productId && id)` | `INSUFFICIENT_INVENTORY` |
| Lot quantity | `lot.quantity >= 1` | `INSUFFICIENT_INVENTORY` (see LW-02: a zero-qty lot is matched first) |
| Cash | `state.finance.cashCents < costCents` | `INSUFFICIENT_FUNDS` before any write |
| Price | `Math.max(1, Math.round(field.acres * 2200))` | `2,200¢ × acres`, exact per-acre band |
| Release record | `id: uniqueBeneficialReleaseId(all fields)`, `untilDay = min(365, day + 34)` | dated record with `beneficialId`, `releasedDay`, `untilDay`, optional `consumedLotId` |
| Ledger | `postLedgerEntry` debit `crop_protection` / credit `cash` | one balanced posting per success |
| Lot consumption | `consumeBeneficialLot` quantity −1 only | decrement occurs; `valueCents` not pro-rated (LW-01) |
| Field write | `fields[fieldIndex] = { ...field, beneficials: [...active, release] }` | active-only compaction (LW-10) |

Rejected calls return the original `state` object unchanged and never reach
`postLedgerEntry` or `consumeBeneficialLot`.

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| Exactly one registration and correct phase/domain | `source-verified` | `src/farmbench/tools/registry/field-work.ts:1876`; `registry.ts:154` |
| Schema admits `fieldId`/`beneficialId` + aliases + `lotId` | `source-verified` | `registry.ts:578`; `input-schema-fallbacks.json['tools']['release_beneficials']` |
| Charges `2,200 × acres` | `source-verified` | `beneficials.ts:168` (`costCents`) |
| Decrements a matching persisted lot | `source-verified` | `beneficials.ts:199,211-220` (`consumeBeneficialLot`) |
| Six-release active cap enforced pre-charge | `source-verified` | `beneficials.ts:152-153` |
| Rejected release posts no cash/inventory | `source-verified` | all `ok:false` returns precede `postLedgerEntry` |
| Duplicate same-day release refused before charge | `source-verified` | `field-work.ts:1897-1910` |
| Release id unique across all fields | `source-verified` | `beneficials.ts:179`; `core/ids.ts:396` |
| Lot value not written down on consumption | `source-verified` | `beneficials.ts:211-220` vs `scoring.ts:853` |
| Zero-qty lot matched before a positive/cash path | `source-verified` | `beneficials.ts:156-166` |

## Notes

- The success payload's `suppression` is computed from the beneficial's own
  `targetPestIds`, not from the field's pressured guilds (LW-09).
- `beneficialFieldEligibility` mirrors crop/cap/duplicate gates but not cash or
  inventory (LW-10).
- The lot path is reachable because `beneficial:lacewing` exists in
  `bee_supply.json`; the catalog prices it per `each` while the release charges
  per acre (LW-04).

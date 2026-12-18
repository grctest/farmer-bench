# Findings and fixes — pollination-service apiary

Severity rubric (from the prompt): **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

## Severity counts

| Severity | Count | Finding ids |
| --- | --- | --- |
| Critical | 0 | — |
| High | 0 | — (F100-01 / F100-02 resolved — see below) |
| Medium | 0 | — |
| Low | 1 | PS-01 |

---

## Open findings

### PS-01 — Calendar-fallback pollination contract reserves colonies but cannot record delivery (Low)

- **Severity:** Low. Localized to the calendar-fallback offer path (no field stand bloom window). The core field-timed rental loop works; this edge case silently downgrades a signed contract to booking-fee-only and removes the colonies' on-farm pollination contribution.
- **Root cause:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers` builds the calendar fallback `POLL-<year>-<startDay>-<endDay>` without `fieldId`/`cropId` (`:194-207`), and `#manageApiaryContracts` `accept_contract` only stamps `apiarySeams.fieldId` inside `if (offer.fieldId === undefined) continue;` (`:507-519`). Downstream, `src/farmbench/engine/bees.ts#rentedHivesForField` (`:815-826`), `createApiarySystem`'s `bloomOverlapDays` accumulation (`:1568-1571`) and the `deliveredColonyIds` filter (`:1712-1716`) all require a seam `fieldId`, so no delivery can be recorded and settlement always takes the `booking` branch (`bees.ts:1788`, `:1805-1809`).
- **Evidence class:** source-verified (current source; also the prompt's "Still open" lead, confirmed at its current symbol owner).
- **Exact file/symbol fix:** In `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers`, when emitting the calendar-fallback offer, attach a resolved `fieldId`/`cropId` chosen from the agent's target blooming field (the `fieldId`/`cropId` arguments already parsed at `:234-235` and `:349-350`), using the same bloom-window projection used by the field-timed path. Concretely: pass the parsed `fieldId`/`cropId` into the fallback branch (`:194-207`) and, when a matching field with `pollinationSensitivity(stand.cropId) > 0` exists, populate `fieldId`, `cropId`, `acres` and `requiredHives` on the fallback offer as the field-timed branch does (`:113-131`, `:176-190`). Then `#manageApiaryContracts` `accept_contract` will stamp each reserved colony's `apiarySeams` entry (`:507-519`), making `rentedHivesForField`, `bloomOverlapDays` and `deliveredColonyIds` observable. If no qualifying field exists, keep the fallback but return an explicit `NO_BLOOM_FIELD` rejection with `enablingTool: manage_bees action=place` rather than selling a service that cannot be delivered. Do not relax the settlement's seam requirement (`bees.ts:1712-1716`) — that would let a caller label a non-existent delivery.
  - Secondary hardening (optional, same ownership): `assertApiaryContracts` (`src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts`) may require that an `accepted` contract with `direction === 'rent-out'` and `status === 'accepted'` after its start day has at least one seam field, so a field-less accepted contract cannot survive a tick unnoticed.
- **Positive regression scenario:** On a fresh opening with established living colonies and at least one field whose stand is projected to bloom, call `manage_bees action=offers` with `fieldId` for that field, accept a `hiveCount` within `maxHives`, and advance to the Night at/after `endDay`. Expected: each reserved colony's `apiarySeams` entry carries the field id; `bloomOverlapDays > 0`; `pollinationFactor` at the flowering tick exceeds the no-hive factor; `settlementKind === 'delivery'`, `fulfilledColonies > 0`, `settlementCents = round(fee × fulfilled × feeFactor)`; the once-keyed `debit cash / credit custom_work` posting appears exactly once; `get_field_status` pollination block shows the higher factor. **source-verified expectation (static trace only; dispatcher not re-probed).**
- **Negative regression scenario:** Invoke the calendar fallback with a `fieldId` that has no pollination-sensitive stand (or omit `fieldId`). Expected: either `NO_BLOOM_FIELD` with the enabling tool (after the fix), or — on the current code — a `booking`-kind settlement at `round(fee × colonyIds.length × 0.25)` with `fulfilledColonies === 0`, `bloomOverlapDays === 0`, `rentedHivesForField === 0` for every field, and no cash beyond the already-posted deposit; `assertApiaryContracts` must still pass. Repeat the accept to confirm `DUPLICATE_YEAR` and no second deposit. **source-verified expectation (static trace only).**

---

## Resolved since prior audit

Both prior High items were re-derived from **current** source (not trusted from the dated report) and are **not** re-reported as open.

### F100-01 — Revenue direction / booking fee / deadline readout / fieldId on seams — RESOLVED

- **Prior claim:** pollination revenue direction and settlement primitives were wrong.
- **Current source evidence (source-verified):** `src/farmbench/engine/bees.ts#createApiarySystem` branches on `const rentedOut = contract.direction === 'rent-out'` (`:1819`) and posts `income` as `debit cash / credit custom_work` (`:1923-1935`) while `rent-in` posts `expense` as `debit contractor_expense / credit cash` (`:1936-1947`). No-delivery settlement posts the 25% `POLLINATION_BOOKING_FEE_SHARE` as kind `booking` (`:1788`, `:1805-1809`); the deadline is returned as `settlementDueDay: offer.endDay` in the accept result (`registry-apiary-contracts.ts:574`); and `accept_contract` stamps `fieldId` on every reserved colony's `apiarySeams` entry for field-timed offers (`:507-519`). Each leg is once-keyed on the weather-independent offer identity (`apiary-booking-fee.ts:31-43`, `:74-88`; `bees.ts:1912-1949`).

### F100-02 — `cancel_contract` routing and once-keyed refund — RESOLVED

- **Prior claim:** `cancel_contract` was not dispatched and had no safe cancellation path.
- **Current source evidence (source-verified):** `src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool` includes `cancel_contract` in its routing set (`:20-27`). `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` implements it (`:255-345`): it refuses unknown/settled/elapsed contracts with specific codes (`NOT_FOUND`, `VALIDATION_ERROR`, `POLLINATION_WINDOW_ELAPSED`), reads the real posted deposit via `pollinationDepositPostedCents` with a legacy boolean fallback (`:295-297`), posts a `debit custom_work / credit cash` reversal under `pollinationDepositRefundOnceKey` (`:298-318`), syncs `finance.cashCents` from the ledger (`:325-330`), removes the contract (`:331-333`) and releases its colony seams (`:287-290`, `:334`). Winter-loss cancellation reconciles through the once-keyed refund in `bees.ts:1015-1044`.

---

## Finding-id crosswalk (historical only)

| Id | Prior severity | Current status | Evidence |
| --- | --- | --- | --- |
| F100-01 | High | Resolved | source-verified re-derivation |
| F100-02 | High | Resolved | source-verified re-derivation |
| PS-01 | Low | **Open** | source-verified re-derivation |

No Critical/High/Medium findings are open. The horizon/profitability question and the 14-day apiary sweep coverage are recorded as evidence limitations in `verification.md`, not as findings, because no dispatcher probe was run and the sweep's apiary driver intentionally exercises inspection only.

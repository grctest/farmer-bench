# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/scenario-prompts/100-pollination-service-apiary-farmer.md`.
All findings below are **source-verified**; no runtime probe was authorized.

Severity: **Critical** = core-loop blocker, state corruption, harness crash, or money mint;
**High** = advertised capability dead, materially misleading, economically exploitable, or a major
compliance gap; **Medium** = partial mechanic, hidden state, or material agent friction;
**Low** = localized schema/document/helper drift.

## Findings table

| ID | Severity | Status | Title | Evidence |
|---|---|---|---|---|
| PS-01 | Low | confirmed (current owner; updated mechanism) | Calendar-fallback acceptance has no bloom stand; colonies are reserved with no possible delivery | source-verified |
| PS-02 | Critical | open | Paid pollination (`rent-out`) is unreachable; every public acceptance is internal and cashless | source-verified |
| PS-03 | Medium | open | Cross-year acceptance uses year-scoped reservation and overwrites the single apiary seam, disconnecting an active contract | source-verified |
| PS-04 | Medium | open | `manage_bees` `reposition` can rebind a reserved colony's seam to another field mid-contract | source-verified |
| PS-05 | Low | open | No shipped scenario or driver exercises offer → accept → settle; the apiary scenario only inspects | source-verified |
| PS-06 | Low | open | `assertApiaryContracts` does not encode one-contract-per-year or require a bound `fieldId` | source-verified |

### Resolved / not re-reported (prior findings guard)

- **F100-01 — resolved.** The settlement branch in `src/farmbench/engine/bees.ts` now distinguishes
  `contract.direction === 'rent-out'` (debit `cash` / credit `custom_work`) from the `rent-in`
  expense branch and syncs `finance.cashCents` from the ledger. It is not reported as open.
- **F100-02 — resolved.** `src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool` routes
  `cancel_contract` to `manageApiaryContracts`; the cancel branch removes the contract, releases
  seams and posts an once-keyed deposit refund. It is not reported as open.
- **PS-01 (the "carries no fieldId" sub-defect) — resolved.** `accept_contract` now requires a
  `fieldId` when the offer has none and stamps it on the contract (`bindingFieldId`, lines
  497-509 and 623). The remaining calendar-fallback issue is recorded below as PS-01.

---

## PS-01 — Low — Calendar fallback has no bloom stand

**Location:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers` and
`#manageApiaryContracts` (accept branch).

**Current behaviour (source-verified).** When no crop stand produces a bloom window, `pollinationOffers`
returns a calendar offer (`POLL-<year>-<start>-<end>`) with no `fieldId`. The accept branch now
rejects a missing `fieldId` (lines 497-509), but it only checks that the bound field exists and
is not a failed stand. It does **not** require a live pollination-sensitive crop stand. A caller
can pass any farm field and create an accepted contract that reserves colonies for the full
nectar-season window with no possible `bloomOverlapDays`. Settlement will always take the booking
branch. Under the current internal-only classification (`PS-02`) the economic effect is zero;
after `PS-02` is fixed this becomes a booking-fee-only stream (25% of the contracted fee with no
delivery).

**Why it matters.** It defeats the delivery-evidence rule and reserves colonies for a window in
which the agent can neither deliver pollination nor earn the delivered fee.

**Exact fix.** In `manageApiaryContracts` accept branch, when `offer.fieldId === undefined`
(calendar fallback) or whenever `offer.cropId === undefined`, require the bound field to have a
live stand with `pollinationSensitivity(stand.cropId) > 0`; otherwise return `VALIDATION_ERROR`
with an enabling `get_fields` hint and a reason naming the missing pollination stand. Alternatively,
mark calendar-fallback offers `observationOnly: true` and refuse acceptance.

**Proposed regression scenarios.**
- Positive: set up a field with a flowering pollination-sensitive stand; accept a calendar-fallback
  offer with that field and verify the contract carries `fieldId` and can accrue `bloomOverlapDays`.
- Negative: call `accept_contract` on a calendar-fallback offer with a bare field (no stand) or a
  corn field; expect `VALIDATION_ERROR`, no contract, no seams, no cash.

---

## PS-02 — Critical — Paid pollination rent-out is unreachable

**Location:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`
(accept branch, especially the `bindingFieldId` lookup and `internalPollination` computation) and
`src/farmbench/engine/bees.ts#pollinationContractIsInternal`.

**Current behaviour (source-verified).**
- `pollinationOffers` derives every field offer from `state.fields` (the farm's own fields).
- `accept_contract` requires `bindingFieldId = offer.fieldId ?? requestedFieldId` and rejects any
  value not present in `state.fields` with `UNKNOWN_FIELD`.
- `pollinationContractIsInternal(state, { fieldId })` returns true whenever that field exists in
  `state.fields`.
- Therefore every accepted contract takes `direction: 'internal'`, posts `feeDepositCents = 0`
  (no booking deposit), and at Night settlement `internalService` forces `nightPayableCents = 0`.
- The offers still advertise `feeCentsPerHive` (derived from the calibrated 6500–9000 band midpoint
  with a seeded 0.9–1.1 factor), and `visibleProfitOpportunities` advertises
  `pollination_contract` as "rent your colonies out for bloom".

The `rent-out` settlement branch exists and is correct (`bees.ts`: `rentedOut` → income ledger
posting, cash synced), but no public tool call can reach it. This blocks the narrow strategy's
entire revenue model ("colonies rented out, no honey").

**Why it matters.** Advertised capability is dead, the narrow enterprise cannot earn its service
fee, and the only reachable economic effect is internal crop pollination (which is a different
business from renting colonies out).

**Exact fix.** Make the buyer target explicit without conflating it with the farm's own fields:
1. Extend `PollinationOffer` with `buyerFieldId`/`targetKind: 'farm' | 'external'` and generate
   external targets from the catalog/neighbour field data (or a dedicated contract-buyer catalog
   entry) when the strategy is a paid service.
2. In `accept_contract`, validate a `rent-out` target against that external target authority rather
   than `state.fields`; keep `pollinationContractIsInternal` only for `targetKind === 'farm'`.
3. Only publish `feeCentsPerHive` and a rent-out opportunity when an external target exists; for
   internal farm-field offers expose an explicit internal/observation marker (or `feeCentsPerHive:
   0`) so the offer does not advertise an uncollectable fee.
4. Add a regression that asserts a rent-out contract posts the deposit at acceptance and the
   final income leg at `endDay` Night.

**Proposed regression scenarios.**
- Positive: accept a rent-out offer with an external target and `hiveCount` within `maxHives` →
  contract `direction: 'rent-out'`, deposit `round(fee × count × 0.25)` posted (debit `cash` /
  credit `custom_work`), Night on `endDay` pays the remaining fee once and `cache`/ledger match.
- Negative: accept an internal farm-field offer → `direction: 'internal'`, `feePosted: false`,
  `feeDepositCents: 0`, and no cash movement at acceptance or settlement.
- Negative: try to pass a caller `feeCentsPerHive` on accept → schema rejection (the fee remains
  engine-owned).

---

## PS-03 — Medium — Cross-year acceptance and single-seam overwrite

**Location:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers` and
`#manageApiaryContracts`; `src/farmbench/engine/bees.ts#activePollinationContractColonyIds` and
`#rentedHivesForField`.

**Current behaviour (source-verified).**
- Reservation is year-scoped: `pollinationOffers` and `accept_contract` build the `reserved` set only
  from contracts with `prior.yearIndex === offer.yearIndex`.
- `pollinationOffers` can produce next-year offers while a current-year contract exists (it
  increments `yearIndex` past the current-year contract).
- Accepting a next-year contract on the same colony overwrites the single `apiarySeams` entry for
  that colony with the new field immediately (there is one seam per colony).
- `contractsWithOverlap` and `rentedHivesForField` read that seam by colony id, so the active
  current-year contract can lose its `bloomOverlapDays` and field-specific hive credit.

In addition, a next-year offer is generated from the current year's stand GDD window (the
`bloomWindows` are built from today's `state.fields`), not from a next-year crop plan.

**Why it matters.** A legal multi-step acceptance order can silently corrupt the current contract's
delivery evidence and field binding.

**Exact fix.**
- Reserve a colony against any accepted contract whose window overlaps the proposed
  `[offer.startDay, offer.endDay]` in any year, not only the same `yearIndex`; reject a conflicting
  acceptance with `COLONY_RESERVED`.
- Store field bindings per contract (or key the seam by `(contractId, colonyId)`) so a later
  contract cannot overwrite an earlier contract's field binding.
- Generate next-year offers only from next-year crop/stand projections, or label them as
  provisional and re-price/re-validate at the next year's stand.

**Proposed regression scenarios.**
- Positive: accept a current-year contract for colony B-001 on F-001; accept a next-year contract
  on B-002; verify both contracts retain their own field bindings and delivery overlap.
- Negative: accept a current-year contract on B-001/F-001, then try a next-year contract on
  B-001/F-002 → reject with `COLONY_RESERVED` (or otherwise preserve F-001 for the current
  contract); verify the current contract's `bloomOverlapDays` and `rentedHivesForField` remain
  intact.

---

## PS-04 — Medium — Reposition can rebind a reserved colony's seam

**Location:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesReposition`
and `src/farmbench/tools/livestock/registry-apiary-upkeep.ts#parseHiveBriefing` /
`#requireStandPlan`.

**Current behaviour (source-verified).** `manageBeesReposition` accepts a `fieldId` briefing and
upserts the colony's seam with that field. `requireStandPlan` only checks that
`standPlanId` is present for a colony reserved by an accepted contract; it does not check that the
new field matches the contract's `fieldId`. A reserved colony can therefore be moved to another
field mid-contract, changing `rentedHivesForField` and `bloomOverlapDays` without going through
cancellation/rebooking.

**Why it matters.** Hidden field rebinding invalidates the contract's delivery evidence and can
silently turn a deliverable contract into a booking-only settlement.

**Exact fix.** In `manageBeesReposition` (and the `place` path), when
`isColonyReservedForPollination` is true, compare the requested `fieldId` with the accepted
contract's `fieldId`; reject a mismatch with `CONTRACT_REVIEW_REQUIRED` (enabling
`manage_bees action=cancel_contract`) and keep the contract binding immutable. If the contract has
no field binding, require one.

**Proposed regression scenarios.**
- Positive: reposition a reserved colony within the contracted field (or with no field change);
  the seam and contract remain valid.
- Negative: attempt to reposition a reserved colony to a different field; expect
  `CONTRACT_REVIEW_REQUIRED` and movement of neither seam nor settlement evidence.

---

## PS-05 — Low — No shipped scenario or driver exercises the paid loop

**Location:** `src/farmbench/runner/scenario-library.ts#SCENARIOS` (`apiary-fortnight`) and
`src/farmbench/runner/lifecycle-drivers.ts#LIFECYCLE_DRIVERS` (`apiary_season_loop`).

**Current behaviour (source-verified).** The `apiary-fortnight` scenario runs
`apiary_season_loop`, which only sends `manage_bees action=inspect` each day. No scenario or
lifecycle driver establishes colonies, takes an offer, accepts a contract or settles one. The
`reference:year` scripted farm does not exercise apiary contracts either.

**Why it matters.** A regression in contract acceptance, seam binding or fee settlement would not
surface before a live model run; the documented paid path has no deterministic acceptance guard.

**Exact fix.** Add a deterministic apiary-contract scenario/driver (or extend
`apiary_season_loop`) that establishes a colony, plants or seeds a pollination-sensitive stand,
accepts an eligible offer, advances to the window end and asserts settlement plus invariants.
Keep the scenario family labelled as a review axis; do not import rule fields.

**Proposed regression scenarios.**
- Positive: run the new scenario on the fixed seed → one accepted contract, one Night settlement,
  ledger entries once, `assertStateInvariants` passes.
- Negative: remove the reserved colony or move the seam before the window → the scenario's
  assertion fails and the contract records booking-only with a zero night payable.

---

## PS-06 — Low — `assertApiaryContracts` omits one-per-year and field binding

**Location:** `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts`.

**Current behaviour (source-verified).** The invariant verifies ids, date ranges, statuses,
accepted-colony liveness, non-overlapping accepted colony windows and settlement recomputation. It
does not check that at most one accepted contract exists per year, nor that an accepted contract
has a valid `fieldId` (or that `direction`/`fieldId` agree with `pollinationContractIsInternal`).
The public handler enforces one contract per year and writes a field, so this is a defensive
invariant gap rather than an agent-reachable corruption.

**Why it matters.** A repaired or externally imported state with a duplicate-year or fieldless
accepted contract passes validation and could then be settled or offered incorrectly.

**Exact fix.** Add to `assertApiaryContracts`:
- reject a second `accepted` contract with the same `yearIndex` (or at least require no two
  accepted contracts for the same year that share a colony/window);
- require `contract.fieldId` to exist in `state.fields` when present, and require an accepted
  contract to carry a `fieldId` if the handler contract is binding;
- require `direction` to match `pollinationContractIsInternal(state, contract)` for contracts that
  carry a direction.

**Proposed regression scenarios.**
- Positive: a valid accepted contract with a farm field and a single year passes.
- Negative: an accepted contract with no `fieldId`, or two accepted contracts for the same year,
  throws `TypeError` from `assertApiaryContracts`.


---

## Implementation status (2026-12-31)

All six findings (PS-01..PS-06) are **implemented and verified** on the current tree.

| ID | Severity | Status | Files / symbols changed | Regression evidence |
|---|---|---|---|---|
| PS-01 | Low | Implemented and verified | Verified in `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` (bound field must carry a pollination-sensitive stand/block; bare or corn field returns `PRECONDITION_FAILED`) | `bun test tests/unit/agent-readiness-v6-pollination-apiary.test.ts` — PS-01 test: bare field and corn field rejected with state unchanged; flowering pumpkin stand accepted with `fieldId` |
| PS-02 | Critical | Implemented and verified | Verified in `src/farmbench/engine/apiary-contracts.ts#pollinationOffers` (field-less `POLL-<year>` offer has `internalService: false`, `feePayableCentsPerHive`), `registry-apiary-contracts.ts#manageApiaryContracts` (field-less accept → `direction: 'rent-out'`, `feePosted: true`, deposit posted), and `src/farmbench/engine/bees.ts` settlement income leg | `bun test tests/unit/agent-readiness-v6-pollination-apiary.test.ts` — PS-02 test: accepts `POLL-0` without `fieldId`, direction `rent-out`, cash increases, Night at `endDay` settles, invariants pass |
| PS-03 | Medium | Implemented and verified | `src/farmbench/engine/apiary-contracts.ts#pollinationOffers` (reservation set now covers every accepted contract in any crop year); `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` (accept reserves colonies bound by any accepted contract and explains reserved shortage); `src/farmbench/engine/bees.ts#acceptedPollinationContractForColony` (new helper) | `bun test tests/unit/agent-readiness-v6-pollination-apiary.test.ts` — PS-03 test: first-year contract on B-001 leaves `maxHives` at 1 on the next-year offer; over-capacity rejected; second contract takes B-002 and B-001's seam stays F-001 |
| PS-04 | Medium | Implemented and verified | `src/farmbench/tools/livestock/registry-apiary-upkeep.ts#requireStandPlan` (reserved colonies reject any requested field different from the accepted contract's `fieldId`, and field-less rent-out colonies reject field binding, with `CONTRACT_REVIEW_REQUIRED`); used by `manageBeesPlace` and `manageBeesReposition` | `bun test tests/unit/agent-readiness-v6-pollination-apiary.test.ts` — both PS-04 tests: reposition to F-002 rejected with unchanged state; same-field move permitted; `place` on a field-less rent-out colony rejected |
| PS-05 | Low | Implemented and verified | `src/farmbench/runner/lifecycle-drivers.ts#runApiarySeasonDriver` (offers → accept_contract on day 5, inspect_contracts after window, settle assertion when horizon covers `endDay`; `DriverResult.apiaryContracts`); `src/farmbench/runner/scenario-library.ts#SCENARIOS` (new `apiary-contract-year` 365-day scenario) | `bun test tests/unit/agent-readiness-v6-pollination-apiary.test.ts` — PS-05 test: scenario exists; 5-day driver run has zero rejected chores and accepted `rent-out` contract; direct window-end Night settles and invariants pass |
| PS-06 | Low | Implemented and verified | `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` (field id must exist; `direction` must agree with internal/rent-out classification; at most one accepted contract per crop year) | `bun test tests/unit/agent-readiness-v6-pollination-apiary.test.ts` — PS-06 test: valid accepted contract passes; unknown field, mismatched direction (both ways) and duplicate accepted year throw `TypeError` |

### Intentional behavior changes

- A colony reserved by any accepted pollination contract is no longer included in
  later-year offer capacity (`pollinationOffers`) and cannot be selected by a
  later acceptance; an accepted contract's field binding is immutable except
  through cancellation. Previously a next-year offer could reuse a current-year
  colony and overwrite its single `apiarySeams` entry.
- `requireStandPlan` now returns `CONTRACT_REVIEW_REQUIRED` when a reserved
  colony's `place`/`reposition` target field differs from its contract's
  `fieldId` (or when a field-less rent-out colony is bound to a field).
- `assertApiaryContracts` now rejects duplicate accepted contracts per crop year
  and directions that disagree with the field binding.

### Verification summary

- `bun test tests/unit/agent-readiness-v6-pollination-apiary.test.ts` — 7 pass, 0 fail.
- `bun test tests/unit/runner/apiary-contract-tools.test.ts` — 6 pass, 0 fail.
- `bunx biome check <touched files>` — 0 errors (3 pre-existing warnings).
- `lat check` — ran (pre-existing repo-wide failures listed in verification.md).
- Note: some pre-existing test files (`tests/apiary-economics.test.ts`,
  `tests/unit/agent-readiness-v6-honey-farmer.test.ts`,
  `tests/unit/runner/pollination-contract-timing-readiness.test.ts`) fail at
  module-load time with `ReferenceError: Cannot access
  'WOOL_LB_PER_SHEEP_SHEARING' before initialization` in
  `src/farmbench/engine/animal-enterprises.ts:80`, unrelated to the apiary
  changes; the same assertions pass when imports are reordered (verified in a
  temporary copy).

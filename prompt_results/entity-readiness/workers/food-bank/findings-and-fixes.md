# Findings and fixes

Re-derived on 2026-12-30 from the current `src/` tree and the non-test `lat.md/`
documents for `prompts/plan-prompt/workers-15-food-bank.md`.

**Method.** Source-first static audit. Evidence classes used below:
`source-verified` (read from current source), `committed-artifact` (checked-in
tests/docs), and `historical` (prior audit notes). No runtime probe, no `bun
test`, no live provider. The committed acceptance suite
(`tests/unit/entity-readiness/workers-food-bank.test.ts`) was read, not run.

**Bottom line.** The food-bank loop's core boundaries are present in source:
identity (`neighbour-foodbank`, `food_bank`), the shared food-safety/traceability
gate, the replay guard (`deriveDonationTransferId` + receipt check), the daily
intake cap and phase window, the cash/NAV boundary (no ledger posting for a
product gift; donated standing neutralised in NAV), and the Night reset all
resolve to live callers. The loop is **not** fully functional: a normal held-lot
refusal is misclassified as a harness fault at the public dispatcher boundary,
the donation gate does not re-run the crop-quality refusal, and the provider's
canonical `product_id` spelling does not reach the product branch.

Severity scale: Critical (money mint / harness crash / core-loop block), High
(advertised capability dead, materially misleading, major compliance gap),
Medium (partial mechanic, hidden state, material agent friction), Low (local
schema/doc/helper drift).

---

## FB-H1 — HIGH: `RESIDUE_HOLD_ACTIVE` is unregistered, so a held-lot donation is a `HARNESS_ERROR`

**Subsystem.** Food-safety gate at the public tool boundary.

**Evidence.** `source-verified`.

- `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` returns
  `{ code: 'RESIDUE_HOLD_ACTIVE', enablingTool: 'get_food_safety_status' }` for
  an active lot hold; this reaches the `donate` handler through
  `lotConsumptionBlock` at `src/farmbench/tools/registry/community.ts` (product
  branch).
- `RESIDUE_HOLD_ACTIVE` is **not** present in
  `src/farmbench/tools/tool-codes.ts` (`TOOL_RESULT_CODE_LITERALS`,
  `DOMAIN_REJECTION_CODES`, `CANONICAL_TOOL_ERROR_CODES`, `ERROR_CODES`).
- `src/farmbench/runner/dispatcher.ts` (`invokeToolCore`, after
  `tool.invoke`) checks `isKnownToolCode(result.code)` and, when false, pushes a
  harness fault and returns `code: 'HARNESS_ERROR'` with `harness: true`.
- `tests/unit/entity-readiness/workers-food-bank.test.ts` FB-01 asserts
  `RESIDUE_HOLD_ACTIVE` by calling `findTool('donate').invoke(...)` directly,
  bypassing the dispatcher, so the suite does not catch this (committed-artifact).

**Impact.** The single most important negative path for a food-bank donation —
an active residue hold — is not a clean domain refusal on the public surface. It
becomes a harness fault, which can mark an attempt non-rankable or corrupt
telemetry even though the agent made a safe, well-formed call. `lat.md/
error-model.md#Tool result codes` requires emitted handler codes to be
registered so they stay domain rejections.

**Exact fix.**

1. In `src/farmbench/tools/tool-codes.ts`, add `'RESIDUE_HOLD_ACTIVE'` to
   `TOOL_RESULT_CODE_LITERALS` (so it joins `TOOL_RESULT_CODES`), and add it to
   `DOMAIN_REJECTION_CODES` so it classifies as `rejected`, not `error`.
2. Add a dispatcher-level regression (not a direct `findTool().invoke` call).

**Regression scenarios.**

- Positive: `invokeTool(session, 'donate', { neighbourId, product, quantity,
  actingAs: 'W-owner' })` on a lot with `lotHoldUntilTick > clock.ticks` returns
  `ok: false`, `code: 'RESIDUE_HOLD_ACTIVE'`, `status: 'rejected'`, with
  `enablingTool: 'get_food_safety_status'` and unchanged state.
- Negative: a genuinely unknown code returned by a stub handler still becomes
  `HARNESS_ERROR` with `harness: true` (the guard must not be loosened
  globally).

---

## FB-H2 — HIGH: donation does not re-run the crop-quality refusal (`DON`, severe moisture)

**Subsystem.** Food-safety/compliance gate on the donation outlet.

**Evidence.** `source-verified`.

- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` evaluates
  `cropQualityRefusal(lotQualityPricingInputs(...))` and refuses a lot for a
  persisted `donRiskPct`, severe moisture, splits, etc. with
  `CROP_QUALITY_REFUSED`.
- `src/farmbench/engine/market-sale-paths.ts#withPersistedRefusalReason` is the
  documented persistence point for that refusal, but it has **zero callers** in
  `src/` — the refusal is never written back to the lot.
- The donation gate (`lotConsumptionBlock` / `sharedOutletLotBlock` in
  `src/farmbench/engine/food-safety.ts`) only reads a persisted
  `refusalReason`, and `UNSOUND_LOT_GRADES` does not include `'sample'` (the
  grade `cropQualityRefusal` assigns to a DON/severe-moisture refusal).
- Therefore a lot that a spot buyer would refuse on quality today can pass the
  donation gate if its grade string is `sample`/`No. 2` and it has no hold,
  residue failure or broken trace record.

**Impact.** A major food-safety compliance gap on a human-consumption outlet:
contaminated or out-of-condition grain can be gifted for standing (the standing
credit, not cash, is the incentive).

**Exact fix.**

1. Express the quality refusal as a shared predicate in
   `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` (or a new
   exported helper) that calls `cropQualityRefusal` with
   `lotQualityPricingInputs`, returning `CROP_QUALITY_REFUSED` with
   `enablingTool: 'sample_lot'`.
2. Wire `withPersistedRefusalReason` at the sale-settlement writer so the reason
   is retained for later outlets, as its comment claims.
3. Keep the donation `resolveDonationLot` product fallback preferring lots that
   pass the upgraded gate.

**Regression scenarios.**

- Positive: a corn lot with `donRiskPct` above the published DON refusal limit
  is refused at `donate` with `CROP_QUALITY_REFUSED`, state unchanged, no
  standing gain, no receipt.
- Negative: a sound `grade: 'Sample'` lot with zero DON risk still donates once
  (the existing FB-01 positive case).

---

## FB-M1 — MEDIUM (preserved id from prior matching audit): `donate` ignores the schema-admitted `product_id`/`productId` alias

**Subsystem.** Schema/alias parity on the donation product branch.

**Evidence.** `source-verified`.

- `src/farmbench/tools/input-schema-fallbacks.ts` `COMMUNITY_COUNTERPARTY_ARG_KEYS
  .donate` admits `product` and `productId`; `TOOL_ARG_ALIASES` maps
  `product_id -> productId`, and `canonicalArgKeys`/`canonicalizeProviderSchema`
  therefore expose `product` **and** `product_id` to the provider.
- `normalizeToolArgKeys` mirrors `product_id` into `productId`; it never maps
  either to `product`.
- The `donate` handler in `src/farmbench/tools/registry/community.ts` reads
  `const productId = stringArg(input, 'product')` only. A call spelled
  `product_id` (the canonical provider spelling) reaches the product branch
  with `productId === ''`, skips it, and falls into the cash branch:
  - without `amountCents` it returns `VALIDATION_ERROR` (perceived as a broken
    tool), and
  - with an `amountCents` value it silently donates **cash** instead of the
    lot.
- A `lotId`-only call has the same problem: the product branch is gated on
  `productId.length > 0`, so donating by lot id alone is impossible.

**Impact.** The primary donation action fails for the provider-canonical
spelling and can misroute a product gift to the cash/charity branch.

**Exact fix.**

- In the `donate` handler read
  `const productId = stringArgAny(input, 'product', 'productId', 'product_id');`
  and gate the product branch on `productId.length > 0 || lotId.length > 0`;
  when only `lotId` is given, resolve the lot and use `lot.productId`.
- Require the cash branch to run only when no product/lot indicator is present.

**Regression scenarios.**

- Positive: `donate` with `product_id: 'corn'` (snake spelling) donates the lot,
  lowers inventory and records a receipt with the lot id.
- Negative: a call with both `product_id` and `amountCents` must not debit cash;
  the product branch wins (or the call is rejected as ambiguous).

---

## FB-M2 — MEDIUM (preserved id): a lot reserved for a pending haul or crop-share settlement can be donated

**Subsystem.** Shared lot-outlet guard (`src/farmbench/tools/settlement-guard.ts#lotSettlementGuard`).

**Evidence.** `source-verified`.

- `src/farmbench/engine/markets.ts` (spot/elevator) refuses a sale above
  `lot.quantity - cropShareReservedQuantity - haulReservedQuantity`.
- `lotSettlementGuard` composes quarantine, graded hold, byproduct, lien and
  contract consent but **not** `cropShareReservedQuantity` /
  `haulReservedQuantity`, and the `donate` handler imports no reservation check.
- So `donate` can consume bushels already promised to a non-terminal
  `haul_grain` work order or a `CROP_SHARE_SETTLEMENT` scheduled item.

**Impact.** The pending haul/crop-share obligation is left short; the deficit
surfaces later as a failed/short settlement, so the agent can accidentally
break a committed delivery through a side door.

**Exact fix.**

- Add a reservations option to `lotSettlementGuard` using
  `cropShareReservedQuantity(state, lot.id)` and `haulReservedQuantity(state,
  lot.id)` (compare against `quantity`), returning a registered code such as
  `RESERVED_FOR_PENDING_DELIVERY` with `enablingTool: 'get_work_orders'`.
- Opt the `donate` handler in with the requested quantity.

**Regression scenarios.**

- Positive: a lot with a live `haul_grain` work order reserving 5 bu refuses a
  6 bu donation and accepts a donation of the 5 unreserved bu (or refuses both
  with the reservation code if the reservation is treated as whole-lot).
- Negative: an unencumbered sound lot still donates normally.

---

## FB-M3 — MEDIUM (preserved id): donation receipts grow without bound and can trip a hard invariant

**Subsystem.** Persistence / invariant bound on `FoodBankIntakeState`.

**Evidence.** `source-verified`.

- `commitDonation` in `src/farmbench/tools/registry/community.ts` appends to
  `donations` with no slice or counter:
  `donations: [...(intake?.donations ?? []), {...}]`.
- `resetFoodBankIntake` (`src/farmbench/engine/community.ts`) preserves the whole
  history across Night and year boundaries.
- `assertFoodBankIntake` (`src/farmbench/engine/state/invariants-community.ts`)
  throws `TypeError` when `intake.donations.length > 10_000`.
- `assertStateInvariants` runs on every `runTick` (validate defaults to true),
  so crossing 10,000 receipts turns a routine donation into a harness-level
  invariant throw.
- `get_community` returns the entire `donations` array (`communityReport`),
  so the response payload also grows monotonically.

**Impact.** Latent state-invariant crash after enough donations (mostly
multi-year or many-lot runs), plus unbounded observation payload.
**Not** a money mint; it is a durability/latency defect.

**Exact fix.**

- Keep a bounded receipt window: retain the most recent N (e.g. 500) receipts in
  `FoodBankIntakeState.donations` for replay detection plus a compact
  `donationCount` high-water field (or a per-lot/day bloom-like key set), and
  align `assertFoodBankIntake` with that bound.
- Slice `communityReport.donations` to the most recent N rows and publish the
  total count.

**Regression scenarios.**

- Positive: 600 sequential donations (different days/lots) do not fail the
  invariant and `get_community` still reports the standing gain and intake.
- Negative: replaying a receipt inside the retained window still returns
  `DUPLICATE_DONATION`.

---

## FB-M4 — MEDIUM: a caller-supplied product label can disagree with the resolved lot

**Subsystem.** Donation receipt provenance.

**Evidence.** `source-verified`.

- In the product branch, `resolveDonationLot(state, productId, lotId)` returns
  the lot by `lotId` verbatim without checking `lot.productId === productId`.
- The handler writes the caller's `productId` into the response and the
  `DonationRecord.productId` while the safety gate reads the real lot.

**Impact.** Provenance/audit receipts can name the wrong product; replay and
traceability reports can disagree. No safety bypass (the gate reads the lot),
but this is the same defect the donation-laundering audit recorded in its
finding 3.

**Exact fix.**

- After resolving `lot`, reject with `VALIDATION_ERROR` (or a registered
  `LOT_PRODUCT_MISMATCH`) when `lot.productId !== productId`; alternatively
  ignore the caller label when `lotId` is given and write `lot.productId`.

**Regression scenarios.**

- Positive: `{ product: 'corn', lotId: 'L-HONEY' }` where `L-HONEY` is honey is
  refused with no state change.
- Negative: matching product + lot succeeds and the receipt records
  `lot.productId`.

---

## FB-L1 — LOW: the donation phase lock is reported as `INTAKE_CAPACITY_EXCEEDED`

**Subsystem.** Donation preconditions.

**Evidence.** `source-verified`.

- `donationPreconditions` returns `INTAKE_CAPACITY_EXCEEDED` when
  `FOOD_BANK_INTAKE_PHASES` excludes the current phase (e.g. night), with
  `enablingTool: 'end_phase'`. Capacity refusals already use the same code, so a
  client cannot distinguish a full outlet from a closed window.
- The public dispatcher normally refuses `donate` at night with
  `PHASE_NOT_ALLOWED` first (`toolsForPhase`), so this branch is defensive only.

**Exact fix.** Return a distinct registered phase code (e.g. `PHASE_LOCKED`)
and keep `INTAKE_CAPACITY_EXCEEDED` for the capacity branch.

**Regression scenarios.**

- Positive: `donationPreconditions` at `phase: 'night'` returns the phase code,
  not the capacity code.
- Negative: over-cap at a valid phase still returns
  `INTAKE_CAPACITY_EXCEEDED`.

---

## FB-L2 — LOW: a quality-refused fruit/flower lot reports `OK` on a paid disposal

**Subsystem.** `disposeRefusedLotForDonation` in the donation product branch.

**Evidence.** `source-verified`.

- For a perennial fruit lot in `FRUIT_REFUSED_GRADES` or a flower lot graded
  `cull`, `disposeRefusedLotForDonation` removes the lot at the published
  disposal cost and the handler returns `code: 'OK'` with
  `data: { disposal: true, outlet: 'donation' }`.
- No standing is granted (correct — refused lots must not earn standing), but
  the top-level `OK` can read as a successful `donate` call to a client that
  only inspects `ok`/`code`.

**Exact fix.** Return a refusal code (e.g. `CROP_QUALITY_REFUSED`) or set a
explicit `disposed: true` status and document it in the description; keep the
disposal side effect once (idempotent).

**Regression scenarios.**

- Positive: donating a `cull` flower lot posts `CROP_QUALITY_REFUSED` (or an
  explicit disposal result), disposes once, and grants no standing.
- Negative: a sound `Sample` fruit lot donates for standing (`OK`, standing +8).

---

## FB-L3 — LOW: the committed food-bank acceptance suite is drifted from the required `actingAs`

**Subsystem.** `tests/unit/entity-readiness/workers-food-bank.test.ts`.

**Evidence.** `committed-artifact` + `source-verified`.

- `donationPreconditions` requires an explicit `actingAs` equal to
  `ORG_OWNER_ID` (`'W-owner'`) or a supervising foreman, else `NO_AUTHORITY`.
- The test helper `donateSound` omits `actingAs` for most calls (only FB-06
  passes it). Those tests would return `NO_AUTHORITY` rather than `OK`.
- The committed test file also asserts `RESIDUE_HOLD_ACTIVE` directly through
  `findTool().invoke`, which hides FB-H1.

**Exact fix.** Pass `actingAs: 'W-owner'` in the helper (or fixtures), keep a
dedicated `NO_AUTHORITY` test, and route at least one negative case through
`invokeTool` so FB-H1 is covered.

**Regression scenarios.**

- Positive: suite passes against the current handler with `actingAs` defaulted
  in the helper.
- Negative: a dedicated test asserts omitted/unknown `actingAs` →
  `NO_AUTHORITY`.

---

## FB-L4 — LOW: no alert or opportunity points an agent at `donate` for unsellable lots

**Subsystem.** Observation/coaching.

**Evidence.** `source-verified`.

- `buildObservation` (`src/farmbench/engine/observe.ts`, projected by
  `observe-views.ts#projectExternalities`) exposes the food-bank neighbour row,
  `donationCount`, `intakeRemainingUnits`, `donationRules`, `standingLedger`
  and `donationHistory`.
- No `observe-alerts.ts` or `profit-opportunities.ts` entry names `donate`
  (`rg -n "\bdonate\b"` returns none), so an agent holding an unsellable sound
  lot is not told to use the outlet by an alert/opportunity.

**Exact fix.** Add an observation alert/opportunity for a sound, unsellable lot
with `enablingTool: 'donate'` and the food-bank neighbour id, respecting the
daily remaining intake.

**Regression scenarios.**

- Positive: a farm with a sound `Sample` lot (and remaining intake) surfaces an
  alert whose `enablingTool` resolves to `donate`.
- Negative: a held/quarantined lot surfaces the refusal alert, not a donate
  alert.

---

## FB-L5 — LOW: receipt `standingGain` can overstate the actual standing delta at the 100 cap

**Subsystem.** `commitDonation` / `adjustNeighbourStanding`.

**Evidence.** `source-verified`.

- `appliedGain = min(gain, 100 - donationStandingPoints[neighbourId])` does not
  consider the neighbour's current standing; `adjustNeighbourStanding` clamps
  the stored standing to 0..100.
- A donation at standing 98 with 0 donated points returns `standingGain: 8`
  while the stored standing only moves to 100 (+2).

**Exact fix.** Compute `appliedGain` as the actual clamped delta
(`after - before`) and store that in the receipt.

**Regression scenarios.**

- Positive: donating at standing 98 records `standingGain: 2` and standing 100.
- Negative: a fresh donation at standing 50 records `standingGain: 8`.

---

## FB-L6 — LOW: `communityReport.pricedStanding` disagrees with scoring below standing 50

**Subsystem.** Observability vs scoring neutralizer.

**Evidence.** `source-verified`.

- `src/farmbench/engine/community.ts#pricedStandingPoints` computes
  `clamped - min(donated, max(0, clamped - 50))`.
- `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` computes
  `max(0, standing - min(donatedPoints, standing))`.
- Both agree above 50 (the scored band); below 50 `get_community` reports a
  higher `pricedStanding` than NAV actually uses. Only the scored value affects
  NAV; this is a readout-drift defect.

**Exact fix.** Have `pricedStandingPoints` call the scoring helper (or share one
`pricedStanding` function) so the observation cannot disagree with NAV.

**Regression scenarios.**

- Positive: with standing 40 and 8 donated points, `get_community` reports the
  same neutralized value used by `environmentalQualityBreakdown`.
- Negative: standing 58 with 8 donated points reports 50 / 0 standing cents.

---

## Verified-correct boundaries (no fix required)

| Boundary | Source | Note |
|---|---|---|
| Food-bank identity and placement | `catalog/data/community/neighbours.json`, `loadCommunityCatalog` | `neighbour-foodbank`, `food_bank`, 3.1 km south, standing 50 |
| Counterparty classification | `counterpartyKindForNeighbour` | `food_bank`; `counterpartyKind('neighbour-foodbank')` is `unknown` |
| Safety gate composition | `lotConsumptionBlock`, `neighbourSaleBlock`, `lotSettlementGuard` | hold, quarantine, unsound grade, traceability, residue, lien, graded-lot and finished-good gates |
| Replay guard | `deriveDonationTransferId`, `donationPreconditions` | `donation-<year>-<day>-<neighbour>-<sourceId>`; varying quantity refuses |
| Daily capacity and phases | `FOOD_BANK_DAILY_INTAKE_CAP_UNITS`, `FOOD_BANK_INTAKE_PHASES` | 1,000 units, morning/afternoon/evening, Night reset |
| Cash/non-cash boundary | `donate` product/cash branches | no `postLedgerEntry` for product gifts; cash only debits `charity`/credits `cash` |
| No `buildSettlementTicket` for a donation | `donate` handler | ticket is only built in `trade_with_neighbour` sell |
| Donated standing neutralized | `environmentalQualityBreakdown` | `standingCents` unchanged by a donation |
| Durable receipt and invariant | `FoodBankIntakeState.donations`, `assertFoodBankIntake` | receipt survives Night and year; duplicate transfer id rejected/throws |
| Authority | `donationPreconditions`, `ORG_OWNER_ID`, `canSupervise` | owner or foreman only |

## Out of scope / not re-reported

- Prior audit IDs FB-L1..L3 from the "matching audit" were not present in this
  workspace and could not be re-verified here; the IDs above are this report's
  own set (FB-H1..FB-L6), with FB-M1..M3 preserved from the orchestrator note.
- Pre-resolved items from the task brief (`FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT`,
  `TOWN_DONATION_MAX_DISTANCE_KM`, identity, safety-gate, replay-guard and
  NAV-neutralisation boundaries) are recorded as verified, not re-reported as
  findings.

---

## Implementation status (re-verified 2027-01-02)

All source claims were re-checked against the current tree before editing.
All findings are now **Implemented and verified**. Evidence is runtime-tested
with targeted `bun test` runs (see `verification.md` for the command list).

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| FB-H1 | High | Implemented and verified | `src/farmbench/tools/tool-codes.ts` (`RESIDUE_HOLD_ACTIVE` in `TOOL_RESULT_CODE_LITERALS` + `DOMAIN_REJECTION_CODES`, present in tree) | `tests/unit/entity-readiness/workers-food-bank.test.ts` `FB-10` (dispatcher seam; `status: rejected`, `code: RESIDUE_HOLD_ACTIVE`) |
| FB-H2 | High | Implemented and verified | `src/farmbench/engine/food-safety.ts` new `lotCropQualityRefusal`, called from `lotGradeHoldQuarantineBlock`; `LotConsumptionBlockCode` gains `CROP_QUALITY_REFUSED` | `FB-11` (dry-bean severe moisture and high-DON barley refused at `donate` with `CROP_QUALITY_REFUSED`; sound sample corn still donates) |
| FB-M1 | Medium | Implemented and verified | `src/farmbench/tools/registry/community.ts` `donate`: reads `product`/`productId`/`product_id` via `stringArgAny`, opens the product branch on product **or** `lotId`, resolves `lotId`-only calls to `lot.productId`, and echoes `resolvedProductId` | `FB-12` (snake_case `product_id`; lot-id-only; `product_id` + `amountCents` never debits cash) |
| FB-M2 | Medium | Implemented and verified | `src/farmbench/tools/settlement-guard.ts` `requestedQuantity` option → `RESERVED_FOR_PENDING_DELIVERY` (added to `tool-codes.ts` literal + domain-rejection lists); `donate` opts in with the requested quantity | `FB-13` (5-bu haul reservation blocks a 6-bu donation and allows the 5-bu balance; unencumbered lot still donates) |
| FB-M3 | Medium | Implemented and verified | `src/farmbench/engine/state/community-state.ts` `FOOD_BANK_RECEIPT_WINDOW` + `donationCount`; `commitDonation` slices/counts; `resetFoodBankIntake` preserves count; `assertFoodBankIntake` bound; `communityReport`/`communityObservationBlock` publish total count and a bounded slice | `FB-14` (600 donations keep a 500-receipt window, `donationCount` 600, `assertStateInvariants` passes, `get_community` total; retained-window replay still `DUPLICATE_DONATION`) |
| FB-M4 | Medium | Implemented and verified | `src/farmbench/tools/registry/community.ts` `donate` rejects a mismatched product label with `VALIDATION_ERROR`/`lotProductId` | `FB-01 > negative: a product label that does not match the resolved lot is refused` |
| FB-L1 | Low | Implemented and verified | `src/farmbench/tools/registry/community.ts` `donationPreconditions` phase branch → `PHASE_NOT_ALLOWED` | `FB-15` (night phase → `PHASE_NOT_ALLOWED`; over-cap in a valid phase still `INTAKE_CAPACITY_EXCEEDED`) |
| FB-L2 | Low | Implemented and verified | `src/farmbench/tools/registry/community.ts` refusal-disposal branch returns `CROP_QUALITY_REFUSED` with `disposal: true`, `standingGain: 0`, `enablingTool: 'dispose_refused_lot'` | `FB-16`; also updated the stale `tests/unit/engine/enh-slice-17.test.ts` `donation disposal authority` case to the new refusal code |
| FB-L3 | Low | Implemented and verified | `tests/unit/entity-readiness/workers-food-bank.test.ts` `invoke` helper defaults `actingAs: 'W-owner'`; no `actingAs`/unknown-operator cases stay `NO_AUTHORITY` | `FB-06` (authorised owner vs unauthorized and omitted) |
| FB-L4 | Low | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` new `foodBankDonationAlerts`, wired into `domainObservationAlerts` (sound `sample` lot, donation gate allows, remaining intake > 0, `enablingTool: 'donate'`, `data.neighbourId`) | `FB-17`; `tests/unit/enabling-tool-integrity.test.ts` (all alert enabling tools resolve) |
| FB-L5 | Low | Implemented and verified | `src/farmbench/tools/registry/community.ts` `standingClampedDelta` and `commitDonation` applied gain | `FB-18` (standing 98 + gain 8 records 2 → standing 100; standing 50 records 8) |
| FB-L6 | Low | Implemented and verified | `src/farmbench/engine/community.ts` `pricedStandingPoints` now equals `environmentalQualityBreakdown`'s `max(0, standing - min(donated, standing))` (verified in tree) | `tests/unit/agent-readiness-v6-neighbour-complaint-farmer.test.ts` NSC6-07 (`standing 40 with 20 donated points → 20` in both paths) |

### Intentional behaviour changes

- A quality-refused perennial fruit lot presented to `donate` now returns
  `CROP_QUALITY_REFUSED` (with `disposal: true`) instead of `OK`; the paid
  disposal side effect and no-standing rule are unchanged.
- A donation whose phase is closed by `donationPreconditions` returns
  `PHASE_NOT_ALLOWED` instead of `INTAKE_CAPACITY_EXCEEDED`.
- `FoodBankIntakeState` receipt history is bounded to the most recent 500 rows
  and a lifetime `donationCount` is published; replay detection covers the
  retained window.
- Replayed or refused lots beyond the 500-receipt window can no longer be
  detected; this is the documented bound from the finding.

### Pre-existing stale tests observed (outside this report's scope)

- `tests/unit/workerfixes-community.test.ts` has 3 failures from the
  pre-existing donation authority gate (`NO_AUTHORITY` / `INVALID_COUNTERPARTY`).
- `tests/unit/engine/enh-slice-17.test.ts` has 2 stale `donation standing cap`
  failures (expected gain 4/8 for a 1-unit gift; `productDonationStandingGain`
  now scales per unit) and 1 unrelated certification failure.

### Golden / reference artifacts

No golden hash regeneration was run (`golden:update`, `reference:year`,
`api:manifest` prohibited). The alert surface gained one low-severity alert on
farms holding a sound `sample` lot; any observation alert snapshot that pins
the full list would need a comparability note.

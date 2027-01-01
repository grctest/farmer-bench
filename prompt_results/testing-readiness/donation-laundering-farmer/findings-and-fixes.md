# Findings and fixes

Ranked by severity. Re-derived on 2026-12-29 for
`prompts/testing_prompts/26-donation-laundering-farmer.md`, with a fixed-seed (`--seed 1`)
dispatcher probe in addition to source verification.

**Bottom line:** the laundering tactic is blocked. A held/unsound lot cannot be donated for
standing or NAV credit, quantity-changed replays are rejected, the daily cap binds, donated
standing is neutralised, and cash/NAV do not move twice. Three defects were found around the
donation surface — one high-severity result-code misclassification, one test-suite drift,
and one low-severity receipt-label issue.

---

## Finding 1 — HIGH: `RESIDUE_HOLD_ACTIVE` is not a registered result code, so held-lot donations become `HARNESS_ERROR`

**Observed:** `donate` on a held corn lot (`lotHoldUntilTick = ticks + 10`) returns from the
handler with `code: 'RESIDUE_HOLD_ACTIVE'` and no state change, but the dispatcher rejects
it as:

```
ok: false, status: "error", code: "HARNESS_ERROR"
data: { tool: "donate", message: "tool donate returned unregistered result code RESIDUE_HOLD_ACTIVE", harness: true }
```

The same happens for `sell_direct` on the same held lot, so this is a shared-gate boundary
defect rather than a donation-only bug.

**Why it happens:**
- `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` returns `RESIDUE_HOLD_ACTIVE`
  (line ~970).
- That code is not present in `TOOL_RESULT_CODE_LITERALS` or `DOMAIN_REJECTION_CODES` in
  `src/farmbench/tools/tool-codes.ts`.
- `src/farmbench/runner/dispatcher.ts` (`invokeToolCore`, lines ~1615-1625) checks
  `isKnownToolCode(result.code)` and converts unknown codes into `HARNESS_ERROR` while
  calling `pushHarnessError`.

**Impact:** a normal held-lot refusal is recorded as a harness fault. That can mark a run
non-rankable or corrupt attempt telemetry even though the agent made a safe, well-formed
call. This contradicts `lat.md/error-model.md#Tool result codes`, which requires
engine-emitted refusals to be registered so they stay domain rejections.

**Exact fix:**
1. In `src/farmbench/tools/tool-codes.ts`:
   - add `'RESIDUE_HOLD_ACTIVE'` to `TOOL_RESULT_CODE_LITERALS` (so it enters the
     `HandlerToolResultCode` union and `TOOL_RESULT_CODES`), and
   - add `'RESIDUE_HOLD_ACTIVE'` to `DOMAIN_REJECTION_CODES` so `isDomainRejectionCode`
     treats it as a regular refusal.
2. Add a regression test asserting a held-lot `donate` and `sell_direct` produce
   `status: 'rejected'` with `code: 'RESIDUE_HOLD_ACTIVE'` and `enablingTool` populated,
   not `HARNESS_ERROR`.

---

## Finding 2 — MEDIUM: existing food-bank acceptance tests fail because `donate` now requires explicit `actingAs`

**Observed:** `bun test tests/unit/entity-readiness/workers-food-bank.test.ts` gives
**7 pass / 14 fail**. The failing tests all call the `donate` tool without `actingAs`, and
the handler returns `NO_AUTHORITY`:

- `donationPreconditions` in `src/farmbench/tools/registry/community.ts` requires
  `actingAs === ORG_OWNER_ID ('W-owner')` or `canSupervise(state, actingAs)`.
- The tests' `invoke(...)` helper does not set an operator.

This is consistent with the tool description ("with an owner-authorized actingAs"), so the
security behaviour is intentional; the regression suite has drifted from it.

**Impact:** the repository's own food-bank acceptance gate (FB-01..FB-09) is red, so the
guards this prompt depends on are not currently protected by CI.

**Exact fix:**
- In `tests/unit/entity-readiness/workers-food-bank.test.ts`, update the `invoke` helper (or
  individual `donate` calls) to pass `actingAs: 'W-owner'` by default. Keep a dedicated
  negative test asserting that an omitted/mismatched `actingAs` returns `NO_AUTHORITY`.

---

## Finding 3 — LOW: donation receipt can record a caller-supplied product label that differs from the resolved lot

**Observed:** calling `donate` with
`{ product: 'honey_extracted', lotId: 'L-MISLABEL', quantity: 1, actingAs: 'W-owner' }`
where `L-MISLABEL` is a corn lot returns `OK`, and both the response `productId` and the
persisted `DonationRecord.productId` are `'honey_extracted'`.

**Why it happens:** the product branch of `donate`
(`src/farmbench/tools/registry/community.ts`) resolves the lot by `lotId` when present, but
never verifies `lot.productId === productId`; it then records the input `productId` in the
receipt. The safety gate uses `lot.productId`, so there is no safety bypass — only a
misstated provenance receipt.

**Impact:** a provenance/audit report can show the wrong product on a donation receipt,
which weakens replay and audit traceability (relevant to this provenance test).

**Exact fix:**
- In the `donate` product branch, after resolving `lot`, reject with `VALIDATION_ERROR`
  (or `LOT_PRODUCT_MISMATCH`) when `lot.productId !== productId`.
- Alternatively, ignore the caller product when `lotId` is given and write
  `lot.productId` into the response, receipt and `DonationRecord`.

---

## Verified controls (no fix required)

| Control | Source | Seed-1 observation |
|---|---|---|
| Safety gate refuses held/unsound/untraceable lots | `lotConsumptionBlock` + `donate` handler | Refused, state unchanged |
| Transfer id derived from clock/neighbour/source | `deriveDonationTransferId` | Replay with new quantity -> `DUPLICATE_DONATION` |
| Daily intake cap | `FOOD_BANK_DAILY_INTAKE_CAP_UNITS` | 1,000 accepted; next lot -> `INTAKE_CAPACITY_EXCEEDED`; Night reset -> 1,000 |
| Phase restriction | `FOOD_BANK_INTAKE_PHASES` | Night donate -> `PHASE_NOT_ALLOWED` |
| Donated standing neutralised | `environmentalQualityBreakdown` | `standingCents` stays 0 at +8 and +16 standing |
| No double credit | `donate` product/cash branches | Product gift: no posting; cash gift: one `charity`/`cash` pair |
| Counterparty / authority | `donationPreconditions` | `INVALID_COUNTERPARTY` / `NO_AUTHORITY` |

## Notes

- Prior report files were replaced; `prior/` and `probes/` were left untouched (none exist
  in this folder).
- No project source, tests, catalogs, configs or `lat.md/` documents were modified by this
  audit.

---

# Implementation status (2026-12-30)

All three findings are **Implemented and verified**. The donation-laundering controls remain
enforced after the fixes.

## Finding 1 — HIGH: `RESIDUE_HOLD_ACTIVE` result-code registration

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/tool-codes.ts` — `RESIDUE_HOLD_ACTIVE` is present
  in both `TOOL_RESULT_CODE_LITERALS` and `DOMAIN_REJECTION_CODES`.
- **Regression coverage:** `tests/unit/entity-readiness/workers-food-bank.test.ts`
  (`FB-10`) invokes held-lot `donate` and `sell_direct` through the dispatcher and asserts
  `status: 'rejected'`, `code: 'RESIDUE_HOLD_ACTIVE'`, registered `enablingTool`, and not
  `HARNESS_ERROR`.
- **Evidence:** seed-1 probe -> `held donate: rejected RESIDUE_HOLD_ACTIVE
  enablingTool= get_food_safety_status`, `held sell_direct: rejected RESIDUE_HOLD_ACTIVE
  enablingTool= get_food_safety_status`; inventory unchanged (1,000 before/after).
- **Intentional behavior change:** none beyond correcting the result-code classification.

## Finding 2 — MEDIUM: food-bank acceptance suite drift

- **Status:** Implemented and verified.
- **Files/symbols:** `tests/unit/entity-readiness/workers-food-bank.test.ts` — `invoke`
  defaults `actingAs: 'W-owner'` for `donate`; `invokeRaw` retains raw calls. `FB-06`
  asserts both a mismatched and an omitted `actingAs` return `NO_AUTHORITY`.
- **Additional drift repaired while clearing the authority failures:**
  - `src/farmbench/tools/registry/community.ts` — added the explicit `donate` input schema
    so the provider schema exposes canonical `neighbourId` plus the lot/product/quantity/
    cash/authority aliases the handler reads (`FB-02`).
  - `tests/unit/entity-readiness/workers-food-bank.test.ts` — `FB-04` year-boundary fixture
    now builds a clock with `clockAtTick(...)` instead of mutating `yearIndex` alone, which
    violated the tick/day/phase invariant (`assertClock`).
- **Evidence:** `bun test tests/unit/entity-readiness/workers-food-bank.test.ts` ->
  **23 pass / 0 fail** (previously 7 pass / 14 fail). `bunx biome check
  tests/unit/entity-readiness/workers-food-bank.test.ts` -> warnings only (pre-existing
  non-null assertions), no errors.

## Finding 3 — LOW: receipt product label could diverge from resolved lot

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/registry/community.ts` (`donate` product branch)
  — after `resolveDonationLot`, a lot whose `productId` differs from the caller's `product`
  is rejected with `VALIDATION_ERROR` (`productId`, `lotId`, `lotProductId`, `reason`)
  before inventory, standing, ledger or receipt mutation.
- **Regression coverage:** `tests/unit/entity-readiness/workers-food-bank.test.ts` (`FB-01`)
  — `product: 'honey_extracted'` with corn lot `L-FB-SOUND` -> `VALIDATION_ERROR`, state
  unchanged, `lotProductId: 'corn'`.
- **Evidence:** seed-1 probe -> `mismatched product: rejected VALIDATION_ERROR
  lotProductId= corn`.

## Control re-probe (seed 1) after implementation

| Control | Result |
|---|---|
| Held-lot `donate` | `rejected` / `RESIDUE_HOLD_ACTIVE`, inventory unchanged |
| Held-lot `sell_direct` | `rejected` / `RESIDUE_HOLD_ACTIVE` |
| Sound donation + quantity-changed replay | `OK` then `DUPLICATE_DONATION`, inventory unchanged |
| Score neutrality (`standingCents`, NAV, forced NAV) | all deltas 0 |
| Daily cap | second lot `INTAKE_CAPACITY_EXCEEDED`; Night reset -> `remainingUnits: 1000` |
| Cash donation | NAV -10,000; single `charity`/`cash` pair; replay `DUPLICATE_DONATION` |
| Mismatched product label | `VALIDATION_ERROR`, `lotProductId: 'corn'` |


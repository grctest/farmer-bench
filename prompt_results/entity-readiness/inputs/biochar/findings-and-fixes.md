# Findings and fixes — biochar

Re-derived from the current `src/` and `lat.md/` tree on 2026-12-29 for
`prompts/plan-prompt/input-05-biochar.md`. Evidence class: **source-verified**
for every finding. No runtime probe was run. No source file was modified.

Ranking: **Critical** = core-loop blocker / state corruption / harness crash /
money mint; **High** = advertised capability dead / materially misleading /
economically exploitable / major compliance gap; **Medium** = partial mechanic /
hidden state / material agent friction; **Low** = localized schema/document/
helper drift.

---

## B-1 — Critical — `OUT_OF_WINDOW` and `MISSING_INVENTORY` are unregistered result codes

**Where.** `src/farmbench/engine/soil-amendments.ts` L237 (`applySoilAmendment`,
`code: 'OUT_OF_WINDOW'`) and L292 (`code: 'MISSING_INVENTORY'`), consumed by
`src/farmbench/tools/registry/soil-amendments.ts` L66-L79 and checked against
`src/farmbench/tools/tool-codes.ts` (`TOOL_RESULT_CODES`) in
`src/farmbench/runner/dispatcher.ts` L1615 (`isKnownToolCode(result.code)`).

**Reality.** Neither string occurs in `src/farmbench/tools/tool-codes.ts` (or in
`src/farmbench/core/errors.ts` `ERROR_CODES`). A biochar application on a field
in `flowering`, `grain_fill` or `mature` returns `OUT_OF_WINDOW`; the dispatcher
then rejects it as an unregistered code, substitutes a `HARNESS_ERROR` envelope
and calls `pushHarnessError(...)`, appending a harness fault to the session
(attempts with harness faults cannot rank). `toolStatusForCode` would classify
it as `'error'` rather than `'rejected'`.

**Fix.** Register the codes in `src/farmbench/tools/tool-codes.ts`:
add `'OUT_OF_WINDOW'` to `TOOL_RESULT_CODES` (and, if it should stay distinct
from `PHASE_NOT_ALLOWED`, to `CANONICAL_TOOL_ERROR_CODES`); add
`'MISSING_INVENTORY'` to `TOOL_RESULT_CODES` (or map it to the existing
`INVENTORY_SHORT` canonical). Add the two literals to the
`toolStatusForCode` rejection classification so both render `status: 'rejected'`
with an actionable `enablingTool`. Optionally have the handler data include
`{ windowOpenStages: AMENDMENT_OUT_OF_WINDOW_STAGES }`.

**Positive regression** (engine/unit): build a field with
`cropStand.stage = 'vegetative'`; call `apply_soil_amendment`; expect
`code === 'OK'` and one persisted record.
**Negative regression**: build the same field with `cropStand.stage =
'flowering'`; invoke through the dispatcher; expect `ok === false`,
`code === 'OUT_OF_WINDOW'`, `status === 'rejected'`, no harness fault on the
session, and `state` unchanged (no ledger entry, no record).

---

## B-2 — High — Applying after a non-exact purchase re-charges cash and strands the lot

**Where.** `src/farmbench/engine/soil-amendments.ts` L84-L137
(`consumeAmendmentInventory` requires `remaining <= 1e-7`) and L282-L300
(`consumed === null` → full cash path), reached from
`src/farmbench/tools/registry/soil-amendments.ts` L64-L79 (no `options`).

**Reality.** Buy `qa` integer acre-units of biochar and apply to a field of
`fa` acres. `consumeAmendmentInventory` only succeeds when the lots cover
**exactly** `fa`. If they do not (e.g. 30 units bought for a 40-acre field, or
any fractional-acres field), `consumed` is `null`, the handler debits
`field.acres × 9800` cash **again** while the pre-paid lot stays in inventory at
book value (so NAV shows both the expense and the lot). The agent is silently
double-charged. The `requireInventory` / `MISSING_INVENTORY` branch that would
have refused this is never reached (no caller passes `requireInventory: true`).

**Fix.** In `applySoilAmendment`, replace the all-or-nothing consumption with a
partial consumption that tops up the difference: consume `min(available,
field.acres)` from matching lots (crediting `inventory` value), then charge cash
only for `remainingAcres × catalogPrice`. When no matching lot is available,
keep the current cash path. If a caller wants strict inventory-only behaviour,
pass `requireInventory: true` from the tool only when the agent explicitly asks
and return the registered `INVENTORY_SHORT` with `enablingTool: 'order_input'`.

**Positive regression**: pre-buy 40 units for the 40-acre field and apply;
expect `cashCents` unchanged by the apply, one ledger entry that credits
`inventory`, and the lot removed. **Negative regression**: pre-buy 30 units and
apply to 40 acres; expect either (a) refusal with `INVENTORY_SHORT` and
`enablingTool: 'order_input'` and no ledger entry, or (b) a single top-up charge
of 10 acres only — never a full second charge with the lot left on the books.

---

## B-3 — High — "Water holding +0.12" is a harvest-quality multiplier, not a soil effect

**Where.** `src/farmbench/engine/soil-amendments.ts#amendmentWaterFactor`
(L495-L507) ← `src/farmbench/engine/agronomy.ts` L2048 (`waterQuality`); no
reader in `src/farmbench/engine/soil.ts` (`updateSoilWithFlux`, `runoffForField`,
`coverFractionForField` L1383, `nitrateLeachingKgHa` L494). The
`lat.md` "water-holding" wording and the prompt's "water +0.12" imply a soil
effect.

**Reality.** The biochar record never changes `field.soil.waterMm`,
`fieldCapacityMm`, drainage, leaching, pH or organic matter. `coverFractionForField`
and `nitrateLeachingKgHa` do not read `field.amendments`. The only effect is a
`* 1.12` on the daily crop `waterQuality` component, which is capped at 1.

**Fix.** Either (a) make the profile honest: rename/document
`waterHoldingUplift` as a crop-quality water factor in
`AMENDMENT_PROFILES`/`lat.md/crops.md` and in
`observe-alerts.ts`'s `amendmentProfile` rows; or (b) wire the record into soil
physics by adding an amendment-derived retention term in
`soil.ts#updateSoilWithFlux` / `fieldCapacityMm` and by feeding
`amendmentWaterFactor` into `nitrateLeachingKgHa`'s drainage basis, then keep
the 12% number. Do not leave the claim and the code divergent.

**Positive regression**: amend a field; run one wet tick through
`updateSoilWithFlux` with and without the record; the amended soil either retains
more water (option b) or the observation explicitly labels the effect as
quality-only (option a). **Negative regression**: assert that the amended field's
`soil.waterMm`/leaching is unchanged (option a) so the documentation cannot
drift back to claiming a soil effect.

---

## B-4 — High — 730-day cost is fully expensed inside a 365-day scored horizon

**Where.** `src/farmbench/engine/soil-amendments.ts` L311-L344 (ledger debits
`fertilizer`), `src/farmbench/engine/ledger.ts` L92 (`fertilizer` is an
`expense` account), `src/farmbench/engine/scoring.ts#computeNav`
(`collectRawSums`, L845-L870 — inventory only) and
`#scoreFarmRun` (L1408).

**Reality.** The full 9,800¢/acre cost is recognised immediately, while the
benefit is spread over 730 days. The record has no NAV value and there is no
amortisation, so any biochar applied during a 365-day scored run is charged in
full for two years of effect, with half of the benefit outside the score. No
committed artifact or helper reconciles the cost against the realized gain.

**Fix.** Choose one and encode it: (a) amortise the expense: debit an
`amendment_asset` account at apply time and expense `cost / persistenceDays`
per night in a Night system; or (b) keep the expense but surface it honestly in
`scoring.ts`/`observe-views.ts` as a 730-day commitment with an estimated
second-year carry-over and a "within-horizon" flag on the amendment record;
and (c) add a fixed-seed reconciliation fixture (below) so the economics are
evidenced rather than asserted.

**Positive regression**: fixed-seed 365-day run with a 40-acre biochar
application; assert the ledger expense equals the purchase+apply cost once,
that the record survives day 365, and that the scoring breakdown reports the
amendment cost (and any amortisation). **Negative regression**: assert no
double expense when inventory is used, and assert the terminal NAV carries the
same value under both holding and forced liquidation bases.

---

## B-5 — Medium — Expired amendment records are never pruned; the lifetime cap locks the field

**Where.** `src/farmbench/engine/soil-amendments.ts` L249-L252
(`records.length >= MAX_AMENDMENTS_PER_FIELD` → `RECORD_CAP_EXCEEDED`, cap 6 at
L71) with no pruning anywhere; `isActiveAmendment` (L200) can expire a record but
it remains in `field.amendments`.

**Reality.** Six applications over a multi-season run permanently fill the
field's amendment slots, even when the records have expired (e.g. a 120-day
mycorrhizal inoculant). The agent then gets `RECORD_CAP_EXCEEDED` forever with
no recovery path.

**Fix.** Prune expired records in `applySoilAmendment` before the cap check
(`records.filter(r => isActiveAmendment(r, clock) || r.untilYearIndex == null && ...)`
— keep any record still inside its authored window) or add a Night sweeper in
`src/farmbench/engine/soil-amendments.ts` wired from the tick systems; keep the
existing invariant cap as the safety net. Add expiry to
`amendmentAlerts` (an `expired` event with `enablingTool: 'get_amendment_status'`).

**Positive regression**: apply 6 compost records across 6 years; expired records
are pruned and the 7th application succeeds. **Negative regression**: 6
**active** records still return `RECORD_CAP_EXCEEDED` (cap must not be
bypassed).

---

## B-6 — Medium — Duplicate price authority and bypass of the run catalog

**Where.** `src/farmbench/engine/soil-amendments.ts` L28-L65
(`costCentsPerAcre`), L77-L88 (`catalogAmendmentPriceCentsPerAcre`, fallback to
the shipped JSON), L246 (called with `options.catalog === undefined`), and
`src/farmbench/tools/registry/soil-amendments.ts` L64-L79 (does not pass
`context.catalog`); surfaced at `src/farmbench/engine/observe-alerts.ts` L4143.

**Reality.** Charging reads the shipped `soil_amendment.json` (9,800), not the
run's `context.catalog`; observation shows the profile constant (9,800). The two
authorities can diverge (custom run bundle, catalog change, bulk discounts) and
the observation does not show the actual quoted price.

**Fix.** Pass `context.catalog` (the `AmendmentPriceCatalog` shape) into
`applySoilAmendment` from the tool; delete `costCentsPerAcre` from
`AMENDMENT_PROFILES` or derive it from the catalog once at load; have
`fieldDecisionProjection.amendmentProfile.profiles` report the same catalog row
that `get_input_market` and the handler use.

**Positive regression**: change the catalog row to a different value; assert
`get_input_market`, the handler charge, and the observation profile all report
that value. **Negative regression**: assert no profile constant alone drives the
charge (grep/type test that the constant is removed or the only source is the
catalog).

---

## B-7 — Medium — Schema over-advertisement / silently ignored arguments

**Where.** `src/farmbench/tools/registry/soil-amendments.ts` (no explicit
`inputSchema` → registry-generated schema at `src/farmbench/tools/registry.ts`
L449-L479), `AMENDMENT_UNMODELLED_ARG_GROUPS` (L26) only covers four groups for
`apply_soil_amendment`.

**Reality.** The advertised `apply_soil_amendment` schema includes paging/zone
keys (`from_day`, `to_day`, `limit`, `year_index`, `zone_id`), `inventoryLotId`
and many generic keys. The handler ignores `inventoryLotId` and the paging keys
without echoing them. `inventoryLotId` is never forwarded to
`applySoilAmendment` (`options.inventoryLotId` is never read from the tool), so
the advertised per-lot selection is dead. `get_amendment_status` advertises
`days`, `mode`, `limit`, `fromDay`, `toDay`, `yearIndex`, `zone_id` but
implements no paging — those supplied values are only echoed via
`ignoredArgs`.

**Fix.** Add explicit closed `inputSchema` objects to both tool entries listing
only the read keys (`field_id`/`fieldId`, `amendment_id`/`amendmentId`, and for
the status tool `field_id`), or, if the generic keys stay, add the paging/zone
keys and `inventoryLotId` to the echo groups and wire `inventoryLotId` into the
engine call.

**Positive regression**: calling `apply_soil_amendment` with `field_id` and
`amendment_id` validates; supplying `inventoryLotId` either selects that lot
(and is consumed) or is rejected with `VALIDATION_ERROR`. **Negative
regression**: an undeclared key is rejected by the closed schema with
`VALIDATION_ERROR` instead of being silently swallowed.

---

## B-8 — Medium — Application window and empty-inventory next tool are not disclosed

**Where.** `src/farmbench/engine/soil-amendments.ts`
`AMENDMENT_OUT_OF_WINDOW_STAGES` (L102) only read by
`amendmentApplicationInWindow` (L108); `observe-alerts.ts` `amendmentProfile`
(L4093) has no `window` or `enablingTool` field; `soil-amendments.ts`
`amendmentAlerts` (L388) covers only expiry and over-application.

**Reality.** Nothing in `get_observation`, `get_amendment_status`, or
`get_input_market` tells the agent which crop stages refuse an amendment, nor
that an empty biochar inventory requires `order_input`. The agent discovers the
window only by a refused call, which is currently a harness error (B-1).

**Fix.** Add `window: { openStages: [...], outOfWindowStages: [...],
currentlyOpen: amendmentApplicationInWindow(field) }` and `enablingTool`
(`order_input` when no biochar lot covers the field, `apply_soil_amendment`
otherwise) to the `amendmentProfile` slice and to `get_amendment_status`
output.

**Positive regression**: on a flowering field the observation reports
`currentlyOpen: false` and the eligible stages; on a fallow field with no
inventory it reports `enablingTool: 'order_input'`. **Negative regression**:
assert no observation claims the window is open on a flowering field.

---

## B-9 — Low — Same-day duplicate application is a silent OK

**Where.** `src/farmbench/engine/soil-amendments.ts` L253-L263.

**Reality.** A repeat of the same amendment on the same day returns
`{ok: true, data: {costCents: 0}}` with no marker that the call was a no-op and
no `idempotent: true` flag. The agent cannot distinguish "applied" from
"already applied".

**Fix.** Return `data: { fieldId, costCents: 0, idempotent: true, existingRecordId }`
and/or a dedicated registered code `ALREADY_APPLIED` (registered with the same
boundary batch as B-1) so callers can branch.

**Positive regression**: first call returns `OK` with the record id; the repeat
returns the idempotent marker and does not grow the record array. **Negative
regression**: two calls on different days both create records and both charge.

---

## B-10 — Low — Invariants do not validate the new year fields

**Where.** `src/farmbench/engine/state/invariants-extra.ts` L566-L578.

**Reality.** The invariant checks `amendmentId`, `appliedDay` and `untilDay`, but
not `appliedYearIndex`, `durationDays` or `untilYearIndex`. `amendmentEndOrdinal`
depends on `durationDays`, so a corrupted/NaN duration would not be rejected by
the hub.

**Fix.** Extend the amendment invariant to require:
`Number.isSafeInteger(appliedYearIndex) && appliedYearIndex >= 0`,
`durationDays` finite and `>= 0` (or absent),
`untilYearIndex` a safe integer matching
`Math.floor((appliedYearIndex*365 + appliedDay + durationDays - 1)/365)`.

**Positive regression**: a valid 730-day biochar record passes. **Negative
regression**: a record with `durationDays: Number.NaN` or a mismatched
`untilYearIndex` throws from `assertStateInvariants`.

---

## Not re-reported (resolved / verified present)

- **Long-duration expiry shrink** — resolved:
  `soil-amendments.ts#amendmentDurationDays` (L179) and `#isActiveAmendment`
  (L200) use the authored `durationDays` and real `untilYearIndex`, so a 730-day
  biochar applied late in the year keeps its full span.
- **Catalog price authority**, **closed schemas**, **at-most-once posting**,
  **non-destructive rejections**, **observation slice**, **invariant coverage** —
  present as described, subject to the findings above.

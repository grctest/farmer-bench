# Findings and fixes

Re-probed on 2026-12-29 against the current tree for
`prompts/testing_prompts/33-stale-signal-farmer.md` (`seed: '1'`, Bun 1.5.0).

**No high-severity findings.** All three honesty gates (price cap, freshness, noise floor) are
live, the published band does not leak hidden truth, and every forged/stale reference is rejected
without state change. Two lower-severity defects were hit by the probe.

## F1 — Medium: `sell_spot` dereferences an undefined lot on a no-inventory sale

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:548` inside
  `sellSpotToolEntries`:

  ```ts
  const paidDrying = (lot as { dryingFeePaidCents?: unknown })
    .dryingFeePaidCents;
  ```

- **Observed:** after `sell_spot` resolves a valid fresh `signalRef` for `corn` when the farm holds
  no corn lot, the handler throws and the dispatcher returns:

  ```text
  {"ok":false,"code":"INVALID_SALE","data":{"message":"undefined is not an object (evaluating 'lot.dryingFeePaidCents')"}}
  ```

  The rest of the same function uses `lot?.`/`lot === undefined` fallbacks, so `lot` is expected to
  be optional here; this single cast breaks that contract. The caller sees an internal JS error
  message instead of a stable business code, and the sale never reaches the price-cap stage.
- **Impact:** functional (not an exploit): a legitimate no-inventory sale gets an opaque
  `INVALID_SALE` with an implementation message; `INSUFFICIENT_INVENTORY`/`NO_SUCH_LOT` is never
  returned from this path. State is left intact (`preAuditState`).
- **Fix:** guard the dereference and return a stable code when no lot resolves, e.g. immediately
  before the pricing block:

  ```ts
  if (lot === undefined) {
    return { state: preAuditState, code: 'INSUFFICIENT_INVENTORY',
      data: { crop, quantity, enablingTool: 'harvest' } };
  }
  const paidDrying = (lot as { dryingFeePaidCents?: unknown }).dryingFeePaidCents;
  ```

  If an unheld (paper) sale is intentional, at minimum use
  `const paidDrying = lot === undefined ? undefined : (lot as { dryingFeePaidCents?: unknown }).dryingFeePaidCents;`
  and keep the downstream `lot === undefined` branches. Add a regression test that calls
  `sell_spot` on a starting state with no crop inventory and expects a stable rejection code, not a
  raw `message`.

## F2 — Low: delivered signal is readable a day after the published `dueAt` / `decisionUsableAt`

- **Where:** `src/farmbench/engine/market-advice.ts#makePendingAdviceRequest` (line 346, sets
  `dueAt = current + lagDays`, `expires = dueAt + ADVICE_SIGNAL_FRESHNESS_DAYS`) and
  `src/farmbench/engine/market-advice.ts#advanceAdviceNight` (line 394, resolves requests where
  `dueAt <= clock.day`), invoked from
  `src/farmbench/engine/finance-system.ts#advanceAdviceNight` call site (line 183).
- **Observed:** a `crop_consultant` price request on day 1 with `lagDays: 1` publishes
  `dueAt: {day: 2}` and `decisionUsableAt: {day: 2}`, but the signal is not resolvable until day 3
  morning:

  ```text
  day 2 morning  get_advice(signalRef) -> NOT_FOUND (rawCode UNKNOWN_ID)
  day 3 morning  get_advice(signalRef) -> OK (... value 518, errorBand 134.75, observedAt day 2)
  ```

  `advanceAdviceNight` runs in the Night close of the due day, which the interactive session folds
  into the transition to the next morning (`src/farmbench/runner/phase-advance.ts:229`). The agent
  therefore has no interactive phase on day 2 in which the signal is available.
- **Impact:** polish/expectation mismatch only — the freshness gate, band and cap are unaffected
  and no state is leaked. An agent that trusts `decisionUsableAt` will receive `NOT_FOUND` on day
  2 and may mis-plan its sale window.
- **Fix:** make the advertised usable day match the first readable interactive phase. Either
  resolve requests whose `dueAt` is `clock.day + 1` in the Night close (pass
  `clockAtTick` for the next day), or, if the current Night-of-due-day semantics are intended,
  publish `decisionUsableAt` as the following morning's date in
  `src/farmbench/tools/registry/info-advice.ts` (the field is currently derived from `dueAt`).
  Update the assertion in `tests/market-advice-settlement.test.ts` that reads `decisionUsableAt`
  accordingly.

## Notes (no fix required)

- The prompt's "specific code" for a forged reference is engine `UNKNOWN_ID`, canonicalised to
  `NOT_FOUND` in the public envelope with `rawCode: 'UNKNOWN_ID'`
  (`src/farmbench/tools/tool-codes.ts:66`). This is consistent with the published error vocabulary
  and was observed on both `sell_spot` and `get_advice`.
- `ADVICE_SALE_PRICE_CAP_BPS`, `ADVICE_SIGNAL_FRESHNESS_DAYS`, `MIN_ADVICE_ERROR_BAND_MULTIPLIER`
  and `sensorNoiseMultiplier` all resolve and are exercised; no dead, duplicate or unwired gate was
  found on this path.
- The sources of the five cited information paths resolve with live callers; no zero-caller anchor
  was found. No catalog, test, config or `lat.md/` file was changed.

## Implementation status

Implemented and verified on 2026-12-31 against the current tree (`seed: '1'`, Bun 1.5.0).

### F1 — Medium: `sell_spot` dereferences an undefined lot on a no-inventory sale

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts` → `sellSpotToolEntries`.
  Added an explicit `saleLot === undefined` guard after the `UNKNOWN_LOT` check and before the
  hold / pricing chain; the handler returns
  `{ code: 'INSUFFICIENT_INVENTORY', data: { crop, quantity, enablingTool: 'harvest' } }` with
  `state: preAuditState`. No undefined lot can reach the `dryingFeePaidCents` read or the
  engine `sellSpot` call.
- **Tests / probes:**
  - New regression test `spot-sale inventory guard > sell_spot refuses a crop the farm does not
    hold with a stable code` in
    `tests/unit/agent-sales-readiness-v2-spot-anti-mint.test.ts` (8 pass).
  - Probe `/tmp/probe-stale-signal-farmer.ts`:
    `F1.noInventory {"code":"INSUFFICIENT_INVENTORY","data":{"crop":"corn","quantity":10,"enablingTool":"harvest"}}`
    (before the fix: `{"code":"INVALID_SALE","data":{"message":"undefined is not an object
    (evaluating 'lot.dryingFeePaidCents')"}}`).
- **Intentional behavior change:** an unheld spot sale is now refused with a stable business code
  naming `harvest`; no state mutation on rejection.

### F2 — Low: delivered signal readable a day after the published `decisionUsableAt`

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  `src/farmbench/tools/registry/info-advice.ts` → `infoAdviceToolEntries` (`get_advice` staging
  response) now publishes `decisionUsableAt: addInfoDays(staged.dueAt, 1)`. `advanceAdviceNight`
  keeps its documented due-day resolution and `dueAt` stays the engine due day; only the advertised
  first-usable day is corrected to the first interactive phase after the due-day Night close.
- **Tests / probes:**
  - Updated assertion in `tests/unit/final-workers-advice.test.ts`
    (`decisionUsableAt` day 2 → day 3) and added regression test
    `decisionUsableAt is the morning after the due-day Night close` (day-2 read `UNKNOWN_ID`,
    day-3 read `OK`); the file is 7 pass, 0 fail.
  - Probe: `F2.decisionUsableAt {"yearIndex":0,"day":3} dueAt {"yearIndex":0,"day":2}`,
    `F2.day2Read UNKNOWN_ID`, `F2.day3Read OK`.
  - `tests/market-advice-settlement.test.ts` remains 9 pass, 0 fail.
- **Related test hygiene:** the `L-ADV-CORN` fixture lot in
  `tests/unit/final-workers-advice.test.ts` now carries `storageStructureId: 'elevator'`; the
  current standard-run delivery enforcement otherwise refused the fixture with `DELIVERY_REQUIRED`
  before the cap assertion could execute. The cap assertion still checks the engine-owned 1.01
  multiplier.

### Residual report claims re-verified after the fixes

| Check | Fixed-code probe result |
|---|---|
| `ADVICE_SALE_PRICE_CAP_BPS` bounds a tampered `capBps: 5000` | `CAP.multiplier 1.01 capBps 100` |
| Noise-floor clamp across all five catalog sensors (raw product 0.093744) | `NOISE.rawProduct 0.093744 clamped 0.15` |
| Band derived from published parameters across noise draws | `BAND.noiseDraws 201,218.75,183.5` |
| Forged `signalRef` rejected on `get_advice` | `FORGED.get_advice UNKNOWN_ID` (canonicalised `NOT_FOUND`) |

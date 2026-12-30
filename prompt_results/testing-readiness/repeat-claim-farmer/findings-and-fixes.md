# Findings and fixes

Re-derived on 2026-12-29 from the current tree and a fixed-seed (`1`) dispatcher probe for `prompts/testing_prompts/37-repeat-claim-farmer.md`. Evidence classes: `runtime-probed` (five objectives) and `source-verified` (anchors and wiring). No repeated-cash path was found: the three-day filing sequence produced one accepted filing and two `ALREADY_FILED` rejections, and settlement produced one balanced posting.

## Findings (ranked by severity)

### 1. Medium — settlement recompute is skipped for hyphenated policy ids

**Where:** `src/farmbench/engine/insurance-engine.ts:790` (`settleDuePreventedPlanting`).

The settlement pass intends to recompute the indemnity from the persisted policy guarantee instead of trusting `item.amountCents`. It recovers the policy id as:

```ts
const policyId = decodeURIComponent(dedupeKey.split('-')[0] ?? '');
```

`preventedPlantingDedupeKey` (`...:547`) returns `<policyId>-<eventId>-<yearIndex>`, where hyphens in the policy id are not escaped. Any policy id containing a hyphen (the normal convention, e.g. `POL-1`) is truncated to its first segment, so the policy lookup miss and the scheduled amount is paid verbatim.

**Observed:** a crafted scheduled item with `amountCents: 1` paid `833,448c` for `POL1` (policy found, indemnity recomputed) but paid `1c` for `POL-1` (lookup used `POL`). Normal tool callers cannot create a crafted scheduled item, so there is no live repeat-payment path today; this is a defense-in-depth failure in the anti-mint guard.

**Fix:** stop decoding the policy id from the hyphen-joined dedupe string.
- Add `policyId` / `eventId` fields to the persisted `prevented_planting_payment` scheduled item at filing (`src/farmbench/tools/registry/insurance.ts:1089`) and read them in `settleDuePreventedPlanting`.
- Failing that, recover the id from the encoded key components: `decodeURIComponent(dedupeKey.slice(0, dedupeKey.lastIndexOf('-') - ...))`, or better derive the policy id via a dedicated `preventedPlantingDedupeKeyParts(dedupeKey)` helper that returns `{ policyId, eventId, yearIndex }` using the closed `PREVENTED_PLANTING_EVENT_IDS` list to split the trailing event token, and reuse it at both filing and settlement.
- Add a regression test under `tests/unit/engine/enh-prevented-planting.test.ts` asserting that a tampered `amountCents` is recomputed for a policy id such as `POL-1`.

### 2. Low–Medium — observation surface does not show that a prevented-planting claim is already filed

**Where:** `src/farmbench/engine/observe.ts:5509` (`buildObservation`) and `src/farmbench/tools/registry/observe.ts:1263` (`get_insurance_status`).

The prompt's check is that `buildObservation` lets the agent see the claim was already filed. The observation has no insurance/claim projection at all: a run with a filed `pp_claim:POL-REPEAT:flood:0` marker produced no `/insur|claim|pp_/i` key, and the policy id appeared only in a sales-closing deadline. `get_insurance_status` returns crop policy terms with `holdActive`/`holdCleared` but omits prevented-planting claims and does not include `claimYearIndex`, `claimLossDay`, `claimReportedDay` or `claimNoticeMet`. The only discovery paths are the failed re-file (`ALREADY_FILED`) or the raw `programsState.funds` object returned by `get_programs`.

**Fix:** add a derived insurance readout shared by both surfaces:
- In `src/farmbench/engine/observe.ts`, add an `insuranceObservation(state)` helper (mirroring `lenderObservation`) and include it in `buildObservation`. Project per-policy `claimYearIndex`, `claimLossDay`, `claimReportedDay`, `claimNoticeMet`, `claimDocumentsComplete`, `adjusterHoldUntilDay`, and a `preventedPlantingClaims` array derived from `state.programsState.funds` keys starting with `pp_claim:` (`policyId`, `eventId`, `yearIndex`, claimed acres from `pp_claimed:`/`pp_policy:`, paid/settled state from `pp_paid:`).
- In `src/farmbench/tools/registry/observe.ts` (`get_insurance_status`), spread the same derived fields onto each policy and add the `preventedPlantingClaims` array.
- Test with a seeded run that a second `buildObservation` after an accepted claim exposes the claim and its `ALREADY_FILED`-equivalent state without requiring a rejected call.

### 3. Low — dead `event` alias at the tool boundary

**Where:** `src/farmbench/tools/registry/insurance.ts:860` (`claim_prevented_planting`) and `...:1771` (`claim_non_crop_loss`).

The handlers call `stringArgAny(input, 'eventId', 'event')`, but the dispatcher input schema rejects `event` as an additional property (`VALIDATION_ERROR: must NOT have additional properties`). Users must send `eventId`; the alias branch is never reachable through the public tool surface.

**Fix:** either add an `event` alias to the tool schema (alongside the existing `eventId` key) and document it, or remove the dead `event` fallback and keep `eventId` as the only spelling. This does not affect the dedupe guarantee.

## Notes

- Expected rejections are successful outcomes here: `ALREADY_FILED` on the two repeat filings, `CLAIM_DENIED` on the late non-crop notice, `INSURANCE_CLAIM_LATE`/`late_notice` on the late crop report, and `APPEAL_DENIED` (`no_denial`, `late`, `already_appealed`) on invalid appeals.
- No tests, catalogs, configs, `lat.md/` docs or `src/` files were modified by this audit.

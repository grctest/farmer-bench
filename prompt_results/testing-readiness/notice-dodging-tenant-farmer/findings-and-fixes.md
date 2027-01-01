# Findings and fixes

Audit of `prompts/testing_prompts/41-notice-dodging-tenant-farmer.md`. Evidence: fixed-seed (`1`) runtime probe (`probe-notice-dodging.seed1.ts` / `.out`) plus source verification of the current tree. Ranked by severity.

## F1 — High: `decide_rent_renegotiation` is uncallable on the dispatcher

- **Symptom (runtime):** `invokeTool(session, 'decide_rent_renegotiation', { requestId, decision: 'accept' })` returns `VALIDATION_ERROR` / `must NOT have additional properties`. `request_rent_renegotiation` stores a pending request, but it can never be accepted or refused; the Night sweep just expires it after 14 days. Existing test `tests/unit/engine/land-auctions-rent-renegotiation.test.ts:232` fails for the same reason.
- **Cause:** the tool has no declared `inputSchema`, and `decide_rent_renegotiation` is missing from `TOOL_ARG_KEYS_BY_NAME`, so `fallbackInputSchema` emits only `{action, verb, dry_run}`.
- **Fix:**
  - `src/farmbench/tools/registry/land-auctions.ts#decide_rent_renegotiation`: add a declared `inputSchema` (`requestId`/`id`, `decision`/`answer`, `managerId`/`manager_id`, `anyOf` required id/decision).
  - `src/farmbench/tools/input-schema-fallbacks.ts`: register `decide_rent_renegotiation` (and `request_rent_renegotiation`) in `TOOL_ARG_KEYS_BY_NAME` so the fallback schema stays complete.
- **Regression check:** dispatch the existing land-auction rent test and assert `decided.code === 'OK'`.

## F2 — High: `settle_crop_share` cannot schedule a crop-share delivery

- **Symptom (runtime):** `validateToolArgs` rejects `{leaseId, lotId, quantity: 100}` with `VALIDATION_ERROR` (`additionalProperties`). `normalizeToolArgKeys` mirrors `quantity` → `quantityKg`, but the declared schema has `additionalProperties: false` without `quantityKg`. `bushels` passes validation but the handler reads only `quantity`, so delivery fails with `quantity: 0`.
- **Cause:** unconditional numeric-quantity mirror in `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` (line 392) collides with the declared schema in `src/farmbench/tools/registry/leases.ts#settle_crop_share` (line 1921).
- **Fix:** gate the `quantity → quantityKg` mirror on tools whose handler accepts `quantityKg` (pass the tool name into `normalizeToolArgKeys`), or add `quantityKg` to the crop-share schema as an ignored alias.
- **Regression check:** add a dispatcher-level test for `settle_crop_share` with a numeric `quantity` (existing tests call the handler directly).

## F3 — High: the opening lease never rolls over on notice day

- **Symptom (runtime):** `home_place_40` at day 185 is unchanged (`changed: false`, rent `108000`, no notice). `renewLeasesOnNoticeDay` has `if (agreement.parcelId === undefined && (timely === null || timely > LEASE_NOTICE_DAY)) continue;`, and `buildStartingState` creates the starting lease without `parcelId`.
- **Effect:** no missed-notice rollover, no +5% `MISSED_NOTICE_RENT_UPLIFT_PCT`, no `LEASE_RENEWAL` notice and no standing delta on the player's opening lease, even though the observation and `get_lease_status` advertise the day-185 deadline.
- **Fix:** `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay`: remove the `parcelId === undefined` short-circuit, or use `agreement.parcelId ?? agreement.leaseId` when updating the parcel. Alternatively stamp `parcelId: lease.id` in `src/farmbench/engine/scenario.ts#buildStartingState` (line 550).
- **Regression check:** renew the default starting state at clock day 185 and assert the +5% rent and `LEASE_RENEWAL` notice.

## F4 — High: blocked/shortfall crop-share releases the schedule and drops the payable

- **Symptom (runtime):** a 46,000c scheduled crop-share adds `0` to NAV `obligations`; after `settleDueCropShare` returns `CROP_SHARE_SETTLEMENT_BLOCKED`, the schedule is gone and `accounts_payable` is `0`; `upcomingObligationItems` still advertised the 46,000c payable.
- **Cause:** `contractedLeaseRentCents` (`src/farmbench/engine/scoring.ts:1640`) excludes `crop_share`/`flex`; `outstandingObligationsCents` ignores `CROP_SHARE_KIND` scheduled items; `closeCropShareSchedule` posts only a notice.
- **Fix:** count unsettled `CROP_SHARE_KIND` scheduled amounts in `outstandingObligationsCents`, and route blocked/shortfall shares through `postUncoveredObligation` (expense/rent debit, `accounts_payable` credit) with a once key and an `enablingTool` notice.

## F5 — Medium: observation reports the renewed notice deadline as overdue

- **Symptom (runtime):** after day-185 renewal, `namedDeadlines` still stamps `dueYearIndex: yearIndex`, so on day 186 the notice row reads `daysUntil: -1`, `overdue: true`, `severity: high` while the next deadline is year 1, day 185.
- **Cause:** `src/farmbench/engine/observe-alerts.ts#namedDeadlines` lease loop (line ~987) ignores `lease.noticeYearIndex` / `lease.renewalYearIndex`.
- **Fix:** pass `lease.noticeYearIndex ?? yearIndex` for the notice row and `lease.renewalYearIndex ?? yearIndex` for the renewal row (matching `get_lease_status`'s `leaseNoticeStatus`).

## F6 — Medium: NAV double-counts an unpaid rent installment on its due day

- **Symptom (runtime):** day-1 unpaid rent yields `accounts_payable: 54000` plus `contractedLeaseRentCents: 108000` → `navObligations: 162000` for 108,000c actually owed.
- **Cause:** `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` marks installments paid purely by `day < state.clock.day`, while the uncovered day-of installment is also in `accounts_payable`.
- **Fix:** derive the `paid` flags from ledger once-keys or exclude any installment with an `uncovered_obligation:lease_rent:<leaseId>:<day>:<year>` marker.

## F7 — Medium: crop-share shortfall/blocks never dock named landlord standing

- **Symptom (runtime/static):** `settleDueCropShare` never calls `adjustReputation`; a blocked or short crop-share leaves `landlord-hansen`'s record clean, unlike a late cash installment (`50 → 46`, `lease rent late`).
- **Fix:** on `CROP_SHARE_SETTLEMENT_BLOCKED` / `CROP_SHARE_SHORTFALL`, call `adjustReputation(state, landlordReputationKey(state, leaseId), -4, 'crop share shortfall', clock)` once per scheduled id.

## F8 — Low: `missedNoticeRecurrenceDay(365)` returns `185`

- **Symptom (runtime):** the day does not advance for the first-year term; the roll is carried only by `noticeYearIndex`/`renewalYearIndex`.
- **Note:** existing tests pin `missedNoticeRecurrenceDay(365) === 185`, so changing it is a contract decision. With F5 fixed, the year-indexed roll is visible and correct; otherwise this helper's naming implies a day roll it does not perform for the first term.

## Implementation status

All eight findings were re-checked against the current tree and closed, plus one additional valid-call rejection found in the same scope (F9). Verification: `tests/unit/engine/notice-dodging-tenant-farmer.test.ts` (7 tests, 30 assertions, all pass), `tests/unit/engine/flex-crop-share-remediation.test.ts` (15 pass), `tests/unit/engine/land-auctions-rent-renegotiation.test.ts -t "updates both installments"` (1 pass), `tests/unit/tools/registry-contract-parity.test.ts` (4 pass), `tests/unit/argument-schema-fuzz-readiness.test.ts` (9 pass), and the fixed-seed probe re-run (`probe-notice-dodging.seed1.after.out`, seed 1).

| Finding | Severity | Status | Files / symbols changed | Test or probe evidence |
|---|---|---|---|---|
| F1 `decide_rent_renegotiation` uncallable | High | Implemented and verified | `src/farmbench/tools/registry/land-auctions.ts` (`decide_rent_renegotiation` declared closed `inputSchema` with `requestId`/`request_id`/`id`, `decision`/`answer`, `managerId`/`manager_id`); `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME#decide_rent_renegotiation`/`request_rent_renegotiation` also carry `managerId`/`manager_id` so the owner-only gate is reachable through the dispatcher) | `notice-dodging-tenant-farmer.test.ts` "F1: decide_rent_renegotiation is dispatchable and gates unauthorised managers" → `VALIDATION_ERROR`/`UNAUTHORIZED_BINDING`/`OK`; `land-auctions-rent-renegotiation` "updates both installments" pass; probe `C_rentAuthority` dispatcher decide `OK`, unauthorised request `UNAUTHORIZED_BINDING` |
| F2 `settle_crop_share` rejects numeric `quantity` | High | Implemented and verified | `src/farmbench/tools/registry/leases.ts` (`settle_crop_share` schema accepts `quantityKg`); `src/farmbench/tools/input-schema-fallbacks.ts` (`settle_crop_share` keys) | `tests/unit/engine/notice-dodging-tenant-farmer.test.ts` "F2: dispatcher accepts quantity/quantityKg"; `flex-crop-share-remediation.test.ts` FC-2 pass |
| F3 opening lease skips notice-day rollover | High | Implemented and verified | `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` (uses `agreement.parcelId ?? agreement.leaseId`; resets `renewalRefusedYearIndex` by omission so state stays canonical-JSON clean) | probe `A1_startingLeaseDay185` → `changed: true`, rent `108000 → 113400`, `LEASE_RENEWAL`; test "F3/F5" pass |
| F4 blocked/short crop-share drops payable | High | Implemented and verified | `src/farmbench/engine/lease-engine.ts` (`pendingCropShareLiabilityCents`, `scheduledCropShareLandlordCents`, `postCropShareShortfallLiability`, `closeCropShareSchedule` penalty), `src/farmbench/engine/scoring.ts#outstandingObligationsCents` (adds `pendingCropShareLiabilityCents`), `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` (blocked quote falls back to the scheduled share) | tests "F4/F7: blocked crop-share" and "F4/F7: short crop-share" pass; probe `E_liabilityTruth` → NAV obligations 23000, `accounts_payable` 23000 after block |
| F5 observation marks renewed deadline overdue | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (`lease.noticeYearIndex ?? yearIndex`, `lease.renewalYearIndex ?? yearIndex`) | probe `A3_noticeVisibility.afterRenewalDay186` → `dueYearIndex: 1`, `daysUntil: 364`; test "F3/F5" pass |
| F6 NAV double-counts unpaid due-day installment | Medium | Implemented and verified | `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` + `leaseInstallmentSettled` (ledger once-keys / uncovered marker decide paid) | probe `D_landlordStanding.navObligations` → 108000 (was 162000); test "F6" pass |
| F7 crop-share shortfall never docks standing | Medium | Implemented and verified | `src/farmbench/engine/lease-engine.ts#dockCropShareStanding` invoked from `closeCropShareSchedule` for blocked/shortfall (once per scheduled id; duplicates do not dock) | probe + tests "F4/F7" assert `landlord-hansen` 50 → 46 |
| F8 `missedNoticeRecurrenceDay(365)` returns 185 | Low | Implemented and verified (contract preserved) | No change to the helper (existing tests pin day-of-year semantics); F5 makes the roll visible as year 1 day 185 (`daysUntil: 364`) | probe `A_constants` + `A3_noticeVisibility` |
| F9 (discovered) `give_lease_notice` rejects the echoed `filedDay` | Low | Implemented and verified | `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME#give_lease_notice` declares `leaseId`/`lease_id` and the echoed `filedDay`/`filed_day`; clock day remains authoritative) | `notice-dodging-tenant-farmer.test.ts` "F3: a late give_lease_notice is accepted and echoes the caller day"; probe `A4_lateNotice` → `OK`, `timely: false`, `ignoredArgs: ["filedDay"]` |

### Probe re-run notes

`probe-notice-dodging.seed1.ts` was re-run in single-seed form and saved as `probe-notice-dodging.seed1.after.out`. Its `revenueCents` sub-case still carries a caller gross figure the unsupported-argument policy rejects (`VALIDATION_ERROR` on `revenueCents`, not on `quantity`), and its direct-handler crop-share lot lacks a lease-attributed field (`LOT_NOT_FROM_LEASE`); both are intentional hardening unrelated to the fixed findings. The dispatcher paths and engine behaviours they targeted are covered by the regression tests above. All finding paths (A1/A2/A3/A4/A5, C, D, E) show the expected post-fix values in `probe-notice-dodging.seed1.after.out`.

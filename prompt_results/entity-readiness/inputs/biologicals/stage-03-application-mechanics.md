# Stage 3 — Application mechanics

**Stage verdict: fully functional** for the advertised numbers: the single
registered `apply_soil_amendment` handler mutates a real field record and feeds a
live uptake multiplier of **1.12 (120 d)** for `mycorrhizal_inoculant` and
**1.05 (60 d)** for `seed_treatment`, with per-acre units and a state-derived
price. The treated-seed prepaid path is a secondary, currently unreachable seam
(BIO-5); its previous double charge is resolved.

## Gate result

| Gate | Result | Basis |
|------|--------|-------|
| Exposed | pass | Exactly one `apply_soil_amendment` registration, no placeholder/shadow entry. |
| Reachable | pass | `field_work`, phases `M/A/E`, no domain prerequisite; reachable on the opening farm. |
| Executed | pass | Dispatcher validates/normalizes and calls the real handler; one balanced ledger posting. |
| Effective | pass | Dated `AmendmentRecord` on the field; uptake factor consumed in agronomy quality product. |
| Observable and recoverable | pass | Same-day idempotency; `get_amendment_status` and field observation show the record. |
| Settled and durable | pass | `fertilizer` debit with `cash` or `inventory` credit; cash recomputed; record survives ticks and year rollover. |
| Repeatable and economical | pass | Repeat on a new day/field works; guard paths refuse without posting. |

## Evidence matrix

| Claim | Source symbol / file | Evidence class |
|-------|----------------------|----------------|
| `apply_soil_amendment` order 24.95, `field_work`, `M/A/E`, action/handler | `tools/registry/soil-amendments.ts#soilAmendmentToolEntries` (lines 42–81) | source-verified |
| Handler reads only `fieldId`/`field_id` and `amendmentId`/`amendment_id`; echoes four unmodelled arg groups | `tools/registry/soil-amendments.ts` (lines 52–79), `AMENDMENT_UNMODELLED_ARG_GROUPS` (lines 26–31) | source-verified |
| Engine refuses unknown field/product, out-of-window stage, full record cap; idempotent same-day record | `engine/soil-amendments.ts#applySoilAmendment` (lines 233–263) | source-verified |
| Cost = round(field.acres × catalog price per acre) + over-application penalty; cash debited once | `engine/soil-amendments.ts#applySoilAmendment` (lines 268–301, 319–354) | source-verified |
| Record carries applied year/day, capped `untilDay ≤ 730`, authored `durationDays`, `untilYearIndex` | `engine/soil-amendments.ts#applySoilAmendment` (lines 302–318) | source-verified |
| Uptake 1.12 / 1.05 multiplied and capped at 1.2 | `engine/soil-amendments.ts#amendmentUptakeFactor` (lines 479–492) | source-verified |
| Live settlement consumer of the factor | `engine/agronomy.ts` (line 1844) | source-verified |
| Authored duration wins over the capped stamp across the year boundary | `engine/soil-amendments.ts#amendmentDurationDays` / `#isActiveAmendment` (lines 179–209) | source-verified |
| Treated-seed record written at planting with no second ledger posting | `engine/crop-completion.ts#applyPlantCompletion` (lines 1255–1270) → `engine/soil-amendments.ts#recordPrepaidAmendment` (lines 440–476) | source-verified |
| Current stand/soil authorities are `stageForStandGdd` and `coverFractionForField`; neither adds a direct biological effect (both profiles have 0 N and 0 water uplift) | `engine/phenology.ts#stageForStandGdd` (lines 650–675), `#advanceCropStandTick` (line 761); `engine/soil.ts#coverFractionForField` (lines 1383–1391); `engine/agronomy.ts` (line 2015) | source-verified |

## Complete trace

- **Public tool/action and exact schema.** `apply_soil_amendment`; generated
  provider schema (no hand-written `inputSchema`), so the handler surface is
  `fieldId|field_id`, `amendmentId|amendment_id` plus shared/common keys (see
  BIO-9). Per-acre rate is not an argument: quantity is `field.acres`.
- **Registration and availability predicate.** One entry in
  `soilAmendmentToolEntries`; spread into `TOOL_REGISTRY` at registry.ts line
  157; `phase: 'M/A/E'`, no `available`/`prerequisite`. `TOOL_BY_NAME` would
  throw on a duplicate at load.
- **Handler.** `asRecord(args)` → `stringArgAny` for the two ids →
  `isAmendmentId` → `applySoilAmendment(state, fieldId, amendmentId,
  state.clock)`; the result code is returned verbatim, which is the source of
  BIO-1 when `OUT_OF_WINDOW` is emitted.
- **Engine mutation.** `applySoilAmendment` writes
  `field.amendments = [...records, record]` with
  `id: AM-<year>-<day>-<n>`, `appliedYearIndex`, `appliedDay`, `untilDay`,
  `durationDays: profile.persistenceDays`, `untilYearIndex`, and optional
  `overApplicationPenaltyCents`. It posts one balanced ledger entry:
  `fertilizer` debit of `costCents`, credit `cash` (cash path) or `inventory`
  (matching acre lot) plus `cash` for any penalty. `finance.cashCents` is
  recomputed from `accountBalanceCents(ledger, 'cash')`.
- **Scheduler/Night caller.** None for the paid application: it is synchronous
  at the tool boundary, not a work order. The agronomy tick reads the persisted
  record each phase through `amendmentUptakeFactor`; `advanceCropStandTick`
  maintains `stand.stage` via `stageForStandGdd`, which is the stage the
  out-of-window gate reads.
- **Persisted state and invariants.** `assertStateInvariants` →
  `invariants-extra.ts#assertSoilAmendmentState` (lines 514–529) bounds
  `amendments.length ≤ 6`, valid id, `appliedDay ∈ 1..365`,
  `untilDay ∈ [appliedDay, 730]`.
- **Observation / alert.** `get_amendment_status` returns the records verbatim
  plus `uptakeFactor`, `waterFactor`, `nitrogenCreditKgHa`; `buildObservation`
  publishes `amendmentProfile` with `remainingDays`, `active`, `slotsUsed`,
  `slotsCap`, `uptakeCap`; `amendmentAlerts` emits expiry/over-applied events.
- **Ledger / NAV settlement.** One posting only. The uptake effect reaches NAV
  indirectly through growing-crop value and graded harvest lots; there is no
  separate amendment receivable.
- **Exact source symbols.** `soil-amendments.ts#applySoilAmendment`,
  `#amendmentUptakeFactor`, `#recordPrepaidAmendment`,
  `#amendmentDurationDays`, `#isActiveAmendment`; `agronomy.ts` (line 1844);
  `crop-completion.ts#applyPlantCompletion`.

## Findings

- BIO-2 (High) — `recordPrepaidAmendment` appends without the six-record cap or
  the over-application penalty. Its trigger (`seedLot.seedTreatment`) has no
  production writer (BIO-5), so reachability is limited to persisted/custom
  states, but the guard gap is source-verified.
- BIO-3 (Medium) — no pruning of expired records; a fully used field cannot be
  re-treated and stale rows remain in status.
- BIO-1 (Critical) — an out-of-window application returns `OUT_OF_WINDOW`, which
  is unregistered and therefore escalates to `HARNESS_ERROR` at the dispatcher
  (see stages 4 and 7).

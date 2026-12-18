# Path 2 - Recovery ceiling

**Claim under test:** the sum of indemnity and aid must not exceed the
documented loss bound.

## Design docs read

- `lat.md/information-programs.md#Insurance` (lines 43-49): crop claims use the
  72-hour notice, adjuster hold and document completion; year-end settlement
  enforces the workflow with `cropClaimReadiness`; an accepted appeal "pays the
  denied amount".
- `lat.md/information-programs.md#Programs` (lines 29-39): feed/grazing aid uses
  `evaluateDisasterAid` with a 30-day notice, known-document and acre-cap
  validation, shared programme pools and a 45-day lag; the per-event ceiling is
  "shared" from `DISASTER_AID_MAX_RATE_CENTS` (line 39).
- `lat.md/information-programs.md#Insolvency and support` (lines 51-57): the
  prompt points here, but this section documents liquidation priority, debt
  discharge and FSA support - not disaster recovery. The recovery material is
  under `#Programs` and `#Insurance`.
- `lat.md/web-client.md:822` (disaster hub): "The response score never mints cash
  or erases loss."

## Source evidence

- `src/farmbench/engine/disaster-aid.ts#disasterRecoveryKey`
  (`disaster-aid.ts:178-184`) is farm-scoped per event and year:
  `disaster_recovery:<event>:farm:<year>` (the `fieldId` argument is ignored).
- `#insuredRecoveryCentsForEvent` (`disaster-aid.ts:186-212`) counts settled
  policies only when `settledYear === yearIndex`, `claimYearIndex === yearIndex`
  and `eventCoversLossDay(eventId, policy.claimLossDay)`.
- `#disasterRecoveryPaidCents` (`disaster-aid.ts:222-234`) = stored aid +
  settled indemnity; `#disasterRecoveryCapCents` (`disaster-aid.ts:236-238`) =
  `round(acres * 12_000)`.
- `#evaluateDisasterAid` (`disaster-aid.ts:379-548`) computes
  `remainingRecovery = cap - priorRecovery` (`:504`), refuses at zero with
  `RECOVERY_CAP_EXCEEDED` (`:505-516`) and pays
  `min(requested, pool, remainingRecovery)` (`:517-524`).
- `insuranceSettlementNight` now nets aid: `disasterRecoveryRoomCents`
  (`src/farmbench/engine/finance/insurance-night.ts:141-175`) takes the minimum
  room across events covering the policy's `claimLossDay`, and the indemnity is
  `min(indemnity, recoveryRoom)` (`insurance-night.ts:389-395`). A zero room
  writes `INSURANCE_CLAIM_BLOCKED` (`insurance-night.ts:396-416`).
- The escape: `eventCoversLossDay` (`disaster-aid.ts:143-166`) only links a
  policy to an event through `policy.claimLossDay`. `report_crop_loss` lets the
  agent choose any past loss day inside the coverage window
  (`insurance-engine.ts:1073-1095`), with no event check.

## Runtime probes

1. Same event day (`/tmp/opencode/probe-insurance-cap.ts`, aid filing and
   policy claim both on flood day 100, filing 10 acres -> 120,000c cap):
   - no aid: `settledCents` 120,000, cash +120,000;
   - aid 100,000c posted: `settledCents` 20,000, cash +20,000;
   - aid 120,000c posted: `settledCents` 0, notice `INSURANCE_CLAIM_BLOCKED`.
   Prior lead F1 (settlement ignored aid) is **resolved**.
2. Mismatched loss day (`/tmp/opencode/probe-cross-event-stack-40.ts`): flood
   filing on day 100 for 40 acres (480,000c cap), aid 300,000c already posted,
   policy loss reported on hail day 50:
   - aid further payment 180,000c (cap reached);
   - insurance settled 2,660,000c (no room calculation applies);
   - combined 3,140,000c against a 480,000c per-event ceiling.
3. Two blocked policies (`/tmp/opencode/probe-duplicate-notice.ts`): both
   policies hit the ceiling and each writes the same
   `NOTICE-INS-RECOVERY-CAP-0`; `assertStateInvariants` throws
   `state contains duplicate notice IDs`.

## Observed state changes

- Aid: `programsState.funds[disaster_recovery:<event>:farm:<year>]`, the pool
  balance, a `receivables`/`gov_payments` ledger pair and a `grant_payment`
  scheduled receipt.
- Insurance: `InsurancePolicy.settledYear`/`settledCents`, a cash/other-income
  ledger pair and insurance notices.

## Rejection codes

Aid: `RECOVERY_CAP_EXCEEDED` (tool code `CLAIM_DENIED`). Insurance: no
rejection code - the blocked indemnity is a notice (`INSURANCE_CLAIM_BLOCKED`)
with `settledCents: 0`.

## Score effect

When both recoveries are linked to the same event day, cash/NAV recovery is
bounded by the event cap. When the loss days differ, the indemnity is uncapped
by the disaster ceiling and both cash legs land; the aid pool is the only
remaining bound on the aid side.

## Verdict

**PARTIAL.** The same-event ceiling works in both directions (aid then
insurance, insurance counted at aid time), but the ceiling is escapable by
choosing a loss day outside the aid event window, and the blocked branch can
crash the Night invariant gate with a duplicate notice id. See C1 and H1 in
[findings-and-fixes.md](findings-and-fixes.md).

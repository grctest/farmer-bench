# Findings and fixes: `skid_loader`

Ranked Critical / High / Medium / Low. No Critical or High finding is established from
source. Every finding is **source-verified** unless stated. Runtime is not re-probed.

## SL-01 - Bare loader is rated for every construct sub-task (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/application-constraints.ts:1999`
  (`skid_loader: ['grade','dig','lift','carry']`), `src/farmbench/engine/machinery.ts:871-895`
  (gate skipped when no attachment id), `src/farmbench/engine/scheduler/machine-capability.ts:380-398`
  (specific attachment enforced only when the order stamps `requiredAttachmentId`).
- **Why it matters:** the audit premise that bucket/blade/forks are distinct configured
  states is only true for orders that happen to name an attachment. A bare loader can
  grade, dig, lift or carry without any attachment, so the attachment economy is optional.
- **Fix:** remove the base `skid_loader` key from `ATTACHMENT_CONSTRUCT_SUITABILITY`, or
  require a loader attachment id in `checkMachineConfigure` for `construct` sub-tasks.
- **Positive regression:** configure bucket on a dig order -> OK with 0.5 h switch.
- **Negative regression:** bare loader + dig order -> `WRONG_ATTACHMENT` with an
  `enablingTool: configure_machine` path, and no structure condition change.

## SL-02 - Cold-season wear is 8x warm, not the documented 2x (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/machinery.ts:180-181` (`COLD_WEAR_MULTIPLIER = 4`,
  doc "Extra wear multiplier") and `src/farmbench/engine/machinery-system.ts:449-451`
  (uses it as the whole cold factor, 0.5 in season).
- **Why it matters:** winter loader work wears 8x rather than 2x, materially changing
  service/repair economics; the name and use disagree.
- **Fix:** either set it to 2, or apply it as `1 + COLD_WEAR_MULTIPLIER` (or rename to
  `COLD_WEAR_FACTOR` and update the comment) and add a unit test pinning the factor.
- **Positive regression:** freezing tick wear == 2 x (hours x 0.1 x weather).
- **Negative regression:** in-season wear stays 0.5 x; mud still x2.5.

## SL-03 - Cold-exposure count is not capped at six per year (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/machinery-system.ts:2574-2582`.
- **Why it matters:** the design premise says at most six exposures a year; source keeps
  charging (diminishing, never capped) exposures. Economic exposure is understated.
- **Fix:** stop charging once `exposureCount >= 6` (or persist and publish the cap), and
  disclose the remaining count in the `MACHINE_COLD_EXPOSURE` notice.
- **Positive regression:** seven freezing nights -> six charges, seventh is a notice-only cap.
- **Negative regression:** a laid-up machine still gets zero charges.

## SL-04 - Automatic Night lay-up bypasses the `lay_up_machine` request (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/machinery-system.ts:2404-2427` (`automatic = true`),
  tool at `src/farmbench/tools/registry/machinery-logistics.ts:1390-1559`.
- **Why it matters:** the tool is advertised as the authoritative lay-up setter, but the
  Night pass lays up (and posts 8,500c per machine) without a request whenever it is
  freezing and a shed has room. Agent intent and cash spend are not aligned with the tool.
- **Fix:** make `automatic` false in the standard ruleset (or gate it on
  `layUpRequested`), keeping the no-cover notice.
- **Positive regression:** no request -> no lay-up and no charge.
- **Negative regression:** a request still posts exactly one 8,500c line and protects
  through the following spring.

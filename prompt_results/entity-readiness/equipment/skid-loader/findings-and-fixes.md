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

Re-verified: `application-constraints.ts:1999` still maps `skid_loader` to all four sub-tasks; `machinery.ts:879` still runs the gate only when `loaderAttachmentId !== undefined`; at activation `machine-capability.ts:435` falls back to the bound loader row as the "attachment", so a bare loader passes. (source-verified)

Improved fix: remove the `skid_loader` key from `ATTACHMENT_CONSTRUCT_SUITABILITY` in one shared edit. The identical fix is proposed by `skid-loader-blade` (BLF-02) and `skid-loader-bucket` (SLB-02); applying it per report would collide, so it must be applied once with all three attachments in the regression set. Note the catalog's own `suitableConstructTasks` field (see NEW-01) must be reconciled in the same change.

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

Re-verified: `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:181`) is used as `(freezing ? COLD_WEAR_MULTIPLIER : 0.5) * (1 + fuelQualityUpliftPct(machine))` (`machinery-system.ts:449-451`), so the freezing/warm ratio is 8x. (source-verified)

Collision note: `self-propelled-sprayer` SPS-07 reports the same constant/prompt drift. One fix (rename or reconcile the constant and pin it in a test) serves all machine reports; do not edit the constant separately per entity.

## SL-03 (Low -> Medium) - Cold-exposure count is not capped at six per year

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/machinery-system.ts:2574-2582`.
- **Why it matters:** the design premise says at most six exposures a year; source keeps
  charging (diminishing, never capped) exposures. Economic exposure is understated.
- **Fix:** stop charging once `exposureCount >= 6` (or persist and publish the cap), and
  disclose the remaining count in the `MACHINE_COLD_EXPOSURE` notice.
- **Positive regression:** seven freezing nights -> six charges, seventh is a notice-only cap.
- **Negative regression:** a laid-up machine still gets zero charges.

Re-verified: `machinery-system.ts:2574-2582` still decays loss by `Math.max(0.1, 1/(1+exposureCount*0.25))` with no cap; the per-night ceiling is 8% (`machinery.ts:1539`). (source-verified)

Re-graded Low -> Medium: this is a missing mechanic, not localized doc drift. Six worst-case nights cost about 32% condition (`8 * (1 + 0.8 + 0.667 + 0.571 + 0.5 + 0.444)`), which on a 3,000,000¢ loader is roughly 700,000¢ of resale value, and the counter is not disclosed. Same shared defect as `self-propelled-sprayer` SPS-01 (graded High there because the asset is 14,000,000¢); the fix is one shared Night-pass change.

## SL-04 (Low -> Medium) - Automatic Night lay-up bypasses the `lay_up_machine` request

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

Re-verified: `machinery-system.ts:2404-2407` still hard-codes `automatic = true`, and the Night post (`:2457-2474`) has no cash check, unlike the tool path (`machinery-logistics.ts:1485`). New gates narrow it: freezing season only, an intact covered `machine_shed` with free floor space, and idle non-out-of-service machines only (`:2389-2449`). (source-verified)

Re-graded Low -> Medium: it is hidden cash spend with no funds guard (the rubric's "hidden state / material agent friction"), the same defect as `self-propelled-sprayer` SPS-02 (Medium). The fix must not disable the explicit tool path, which already returns `NO_COVERED_STORAGE`/`SHED_FAILED` and posts once.

## New findings (enhancement pass)

## NEW-01 - `suitableConstructTasks` catalog field has no engine consumer (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/catalog/equipment.ts:131` (schema) and `equipment.json:432, 461, 490, 519` (rows for loader, bucket, blade, forks). The live gate is the hard-coded `ATTACHMENT_CONSTRUCT_SUITABILITY` (`application-constraints.ts:1993-2000`).
- **Why it matters:** two tables describe the same suitability rule and only one is read. The gate's own doc comment says "the catalog row stays authoritative" (`application-constraints.ts:1988-1991`), but editing the catalog row would change nothing while editing the hard-coded map changes behaviour silently. The two could drift without a test failing.
- **Fix:** make `constructAttachmentGate` read the catalog `suitableConstructTasks` of the attachment (passing it in from `machine-capability.ts:435-450` and `checkMachineConfigure`), and delete `ATTACHMENT_CONSTRUCT_SUITABILITY`; or delete the catalog field if the map is intended to be authoritative, and fix the comment.
- **Positive regression:** changing a catalog row's `suitableConstructTasks` changes the gate verdict in the same test.
- **Negative regression:** the base loader remains suitable for all four sub-tasks until the `skid_loader` row is deliberately restricted, and bucket/blade/forks keep their current lists.

## Enhancement pass summary

| ID | Disposition | Evidence |
|----|-------------|----------|
| SL-01 | Confirmed (Medium) | `application-constraints.ts:1999`; `machinery.ts:879`; `machine-capability.ts:435` |
| SL-02 | Confirmed (Low) | `machinery.ts:181`; `machinery-system.ts:449-451` |
| SL-03 | Corrected: Low -> Medium | `machinery-system.ts:2574-2582`; `machinery.ts:1539` |
| SL-04 | Corrected: Low -> Medium | `machinery-system.ts:2404-2474` |
| NEW-01 | New (Low) | `catalog/equipment.ts:131`; `application-constraints.ts:1993-2000` |

Fix collisions: SL-01's fix is shared with `skid-loader-blade` BLF-02 and `skid-loader-bucket` SLB-02; SL-03's with `self-propelled-sprayer` SPS-01 and the two row-crop tractor reports; SL-04's with `self-propelled-sprayer` SPS-02; SL-02's with `self-propelled-sprayer` SPS-07. Each is one shared-helper change, not four.

# Stage 5 - Minimum standard

Question: trace `WELFARE_MINIMUM_STANDARD`; is falling below it enforced on delivery?

## Evidence chain

- Constant: `src/farmbench/engine/livestock-constants.ts:7` (`50`), re-exported by `livestock-welfare.ts:24` and `livestock-processing.ts:40`.
- Processor delivery gate: `src/farmbench/tools/livestock/registry-livestock-depth.ts:596-616` returns `DELIVERY_REJECTED` when the herd's `welfareReport.score < WELFARE_MINIMUM_STANDARD`, with `minimumScore` and `meetsMinimumStandard` in the data.
- Acceptance gate: `processorDeliveryAcceptance` (`livestock-processing.ts:964-1024`) adds the reason `welfare below processor floor` when `welfareScore < DELIVERY_WELFARE_FLOOR` (`livestock-processing.ts:481`, equal to the same constant).
- Transport gate: `processorTransportSettlement` (`livestock-processing.ts:1118-1151`) rejects with `DELIVERY_WELFARE_BELOW_FLOOR` when either the starting welfare or the transport score is below the floor.
- Broiler grade: `meatChickenGrade` returns `processing` below the standard (`livestock-processing.ts:907-913`).
- Health/lifecycle: `src/farmbench/engine/livestock-health.ts:421,452` pushes a `WELFARE` reason below the standard.
- Certification gate: `farmMeetsWelfareStandard` (`livestock-welfare.ts:286-288`) is checked for welfare certification (`certifications.ts:404-412`).

## What works

The floor is enforced at multiple real gates (processor delivery, acceptance, transport, broiler grade, certification), not merely displayed.

## What is broken or missing

- **The farm-wide standard is reported but not enforced at delivery.** `registry-livestock-depth.ts:594-596` computes `farmCompliant = farmMeetsWelfareStandard(state)` and includes it in a rejection payload, but the rejection condition is only the delivered herd's score (`:604`). The comment claims "the derived index for this herd plus the farm-wide standard", which the code does not do.
- No observation publishes that a herd is below the floor before the delivery is attempted; `get_welfare_report` shows `meetsMinimumStandard`, but the main observation only carries `eligible`.

## Agent impact

The agent can deliver a compliant herd while another herd is below standard and will not be blocked; the comment suggests otherwise.

## Fix

- Either enforce `farmCompliant` in the delivery gate (and document it) or correct the comment to say it is reported, not enforced.
- Surface `belowStandardCount` and the offending herd ids in the observation.

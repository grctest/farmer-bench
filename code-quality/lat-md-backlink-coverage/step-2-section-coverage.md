# Step 2 — Section coverage for undocumented symbols

This step maps each undocumented symbol to the **existing** `lat.md/` section that already describes its behavior. No new section is required for any case found: every symbol below is already discussed in prose, so the proposed change is a source backlink plus a narrow prose link, not more prose volume.

## Method

A script collected all backtick code spans in non-test `lat.md` docs, kept identifiers matching exported declarations in `src/farmbench/`, and discarded any identifier that already appears as a `[[src/...#fragment]]` link somewhere in the docs. Each survivor was then checked for an adjacent `@lat:` comment in its source file (a 15-line look-back window): all 21 had none.

## Coverage map (21 symbols)

| # | Symbol (source) | Prose location | Existing target section | Proposed action |
|---|---|---|---|---|
| 1 | `runLifecycleDriver` — `src/farmbench/runner/lifecycle-drivers.ts:743` | `lat.md/agent-readiness.md:95` | `runner-scripts#Scripted runs and runners#Lifecycle drivers` | Add `@lat:` to declaration; convert code span to `[[src/farmbench/runner/lifecycle-drivers.ts#runLifecycleDriver]]` |
| 2 | `resolveOwnerExposure` — `src/farmbench/engine/owner-exposure.ts:149` | `lat.md/community-welfare.md:53` | `community-welfare#Community and welfare#Owner work capacity` | Add `@lat:`; convert code span to narrow link |
| 3 | `OWNER_CAPABILITY_TOOLS` — `src/farmbench/engine/owner-exposure.ts:137` | `lat.md/community-welfare.md:53` | same as #2 | Add `@lat:`; convert code span to narrow link |
| 4 | `HEAT_STRESS_TEMP_C` — `src/farmbench/engine/safety-system.ts:33` | `lat.md/environmental-systems.md:29` | `environmental-systems#Environmental systems#Worker safety` | Add `@lat:`; convert code span to narrow link |
| 5 | `ERGONOMIC_HOURS_THRESHOLD` — `src/farmbench/engine/safety-system.ts:20` | `lat.md/environmental-systems.md:29` | same as #4 | Add `@lat:`; convert code span to narrow link |
| 6 | `assertOwnerWorkState` — `src/farmbench/engine/state/invariants-extra.ts:557` | `lat.md/invariants.md:17` | `invariants#Invariants#Foundation and extra` | Add `@lat:`; convert code span to narrow link |
| 7 | `assertDelegationState` — `…/invariants-extra.ts:483` | `lat.md/invariants.md:17` | same as #6 | Add `@lat:`; convert code span to narrow link |
| 8 | `assertIncidentState` — `…/invariants-extra.ts:1372` | `lat.md/invariants.md:17` | same as #6 | Add `@lat:`; convert code span to narrow link |
| 9 | `assertValueAddedState` — `…/invariants-extra.ts:707` | `lat.md/invariants.md:17` | same as #6 | Add `@lat:`; convert code span to narrow link |
| 10 | `assertSecurityState` — `…/invariants-extra.ts:1205` | `lat.md/invariants.md:17` | same as #6 | Add `@lat:`; convert code span to narrow link |
| 11 | `assertFarmPlanState` — `…/invariants-extra.ts:1314` | `lat.md/invariants.md:17` | same as #6 | Add `@lat:`; convert code span to narrow link |
| 12 | `assertImageryState` — `…/invariants-extra.ts:1277` | `lat.md/invariants.md:17` | same as #6 | Add `@lat:`; convert code span to narrow link |
| 13 | `assertLandEnterpriseState` — `…/invariants-extra.ts:1245` | `lat.md/invariants.md:17` | same as #6 | Add `@lat:`; convert code span to narrow link |
| 14 | `failedInfrastructureKinds` — `src/farmbench/engine/infrastructure-assets.ts:312` | `lat.md/land-water.md:55` | `land-water#Land, leases, and water#Farm utilities` | Add `@lat:`; convert code span to narrow link |
| 15 | `FAILED_BARN_CAPACITY_LOSS_HEAD` — `…/infrastructure-assets.ts:298` | `lat.md/land-water.md:55` | same as #14 | Add `@lat:`; convert code span to narrow link |
| 16 | `failedStorageSpoilageFactor` — `…/infrastructure-assets.ts:304` | `lat.md/land-water.md:55` | same as #14 | Add `@lat:`; convert code span to narrow link |
| 17 | `drenchEfficacy` — `src/farmbench/engine/livestock-husbandry.ts:616` | `lat.md/livestock-systems.md:79` | `livestock-systems#Livestock systems#Herd-work days` | Add `@lat:`; convert code span to narrow link |
| 18 | `vaccineEfficacy` — `src/farmbench/engine/herd-work.ts:363` | `lat.md/livestock-systems.md:79` | same as #17 | Add `@lat:`; convert code span to narrow link |
| 19 | `fullConditionValueCents` — `src/farmbench/engine/machinery.ts:234` | `lat.md/machinery-labor.md:11` | `machinery-labor#Machinery, labor, and stores#Machinery wear` | Add `@lat:`; convert code span to narrow link |
| 20 | `FOREMAN_TASK_ALLOWLIST` — `src/farmbench/engine/delegation.ts:281` | `lat.md/scheduler.md:55` | `scheduler#Work scheduling#Supervisor hierarchy` | Add `@lat:`; convert code span to narrow link |
| 21 | `useAutomationAsset` — `src/farmbench/engine/automation-assets.ts:281` | `lat.md/scheduler.md:61` | `scheduler#Work scheduling#Capital automation` | Add `@lat:`; convert code span to narrow link |

## Representative source verification

- `src/farmbench/engine/safety-system.ts:19-20` — `/** Hours of repetitive field work before strain risk starts accruing. */ export const ERGONOMIC_HOURS_THRESHOLD = 6;` and `:32-33` `HEAT_STRESS_TEMP_C = 32`; both constants are consumed by `ergonomicInjuryRate` (`:23`) and `heatInjuryFactor` (`:36`), exactly the behavior `lat.md/environmental-systems.md:29` describes.
- `src/farmbench/engine/owner-exposure.ts:136-149` — `OWNER_CAPABILITY_TOOLS` is the dispatcher's owner-capability map and `resolveOwnerExposure` is the single choke, matching the `lat.md/community-welfare.md:53` prose.
- `src/farmbench/engine/infrastructure-assets.ts:297-323` — `FAILED_BARN_CAPACITY_LOSS_HEAD`, `failedStorageSpoilageFactor` (capped at 2×), and `failedInfrastructureKinds` match the three claims at `lat.md/land-water.md:55`.
- `src/farmbench/runner/lifecycle-drivers.ts:739-748` — `runLifecycleDriver` runs one canonical driver through public dispatcher tools; `lat.md/agent-readiness.md:95` names it as the verification path.

## New-section decision

**None.** All target sections have a leading paragraph and already contain the behavior description. Adding a section would duplicate prose and violate the "focused snapshot, not changelog" guidance in `AGENTS.md`. The only proposed additions are backlinks and narrow wiki links.

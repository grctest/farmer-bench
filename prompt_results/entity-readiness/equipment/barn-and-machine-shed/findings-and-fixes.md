# Findings and fixes - The barn-and-machine-shed manager (barn / machine_shed)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| BS-SHELTER-CREDIT | Medium | Open | Shelter credit is only partially rechecked |
| BS-OPEN-NAV | Medium | Historical, not re-verified | Opening NAV anchors may exceed the cash realisation |

## BS-SHELTER-CREDIT - Shelter credit is only partially rechecked

**Severity:** Medium  
**Status:** Open

**Claim.** A bare `laidUp` stamp can spare a machine from cold exposure without a live check that the referenced shed still stands at usable condition, so a destroyed shed can still protect a machine.

**Evidence.** Source-verified note in prompt: `src/farmbench/engine/machinery-system.ts#layUpCoverActive` re-checks the shed, but the prompt records BS-01 as still open at source for the remaining paths. Not re-probed.

**Fix.** `src/farmbench/engine/machinery-system.ts#layUpCoverActive`

**Regression scenarios.**

- Positive: A machine laid up in a storm-destroyed shed takes exposure loss, and one in a sound shed does not.
- Negative: A machine with no lay-up record is charged the same as before.

## BS-OPEN-NAV - Opening NAV anchors may exceed the cash realisation

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The opening resale figures for the barn and shed are book anchors; a same-day sale prices condition and damage, so the agent may not realise the anchor.

**Evidence.** Prompt note records remaining NAV-anchor caveats; sale is `src/farmbench/tools/registry/structures.ts#structureSaleGrossCents`. Not re-probed.

**Fix.** `src/farmbench/engine/scenario.ts#STRUCTURES`

**Regression scenarios.**

- Positive: Opening resale equals the day-0 sale quote and any write-down appears once at sale.
- Negative: A maintained structure still outsells a storm-damaged one.

Back to the [pack index](README.md).

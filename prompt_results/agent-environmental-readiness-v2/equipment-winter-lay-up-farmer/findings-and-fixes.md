# Findings and fixes - equipment winter lay-up

Severity is judged for an AI agent playing a 365-day season through the public tools: can it decide storage, pay for it, and be rewarded for protection?

Counts: Critical 0, High 2, Medium 4, Low 3.

| Id | Severity | Summary |
|---|---|---|
| EWL-01 | High | Night lay-up is hard-coded automatic; the agent's request seam is dead and `applyMachineLayUp` is private |
| EWL-02 | High | Lay-up deadline is calendar-only while cold damage is temperature-driven |
| EWL-03 | Medium | Night lay-up posts 8,500 c without a cash guard, unlike the tool |
| EWL-04 | Medium | Losing shed cover is silent; the generic notice tells laid-up machines to lay up |
| EWL-05 | Medium | The Night pass and the tool disagree on guards (out-of-service, busy, cash) |
| EWL-08 | Medium | The persona profit lens is a static machine-condition rewrite; no 365-day comparison |
| EWL-06 | Low | Repeat cold exposure is sublinear and undocumented |
| EWL-07 | Low | Two recovery paths with different prices: `unlay_machine` 8,500 vs free `draw_machine_from_layup` |
| EWL-09 | Low | `lay_up_machine` silently ignores its declared `daysUntilFreeze`/`fuelLitres`; storage cost lands in `repairs` |

## EWL-01 - Automatic lay-up overrides the agent

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/machinery-system.ts:2476-2512` (`const automatic = true`, dead request branch), `:685` (call in the Night pass); `src/farmbench/tools/registry/machinery-logistics.ts:1564-1800` (tool path).
- **Why it matters:** every eligible machine is stored and charged 8,500 c in the calendar freeze window without the agent asking; `layUpRequested` is never set true; the "requires an explicit request" notice is unreachable. The function is not exported, so the policy cannot be called or tested directly.
- **Exact fix:** export one `layUpMachine` routine; gate the Night pass on `machine.layUpRequested === true` (set by the tool) or keep automatic storage but add a per-machine `skipAutoLayUp`, document the policy in the tool description, and delete the dead branch.
- **Positive regression:** a machine with no request is neither stored nor charged; a requested machine is stored once and charged 8,500. **Negative regression:** an already-protected machine is never charged twice; busy/out-of-service machines are still skipped.

## EWL-02 - Calendar deadline vs temperature damage

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/machinery-system.ts:2478-2479` (`isFreezingSeason(clock.day)`) vs `:2606-2620` (temperature passed); `src/farmbench/engine/machinery.ts:1589-1602`.
- **Why it matters:** a sub-zero October night charges cold-soak while lay-up is inactive; the tool's `daysUntilFreeze` is calendar-based.
- **Exact fix:** resolve the day's temperature once in the Night pass and pass it to both passes; label the tool preview `calendar` if it stays calendar-based.
- **Positive regression:** a sub-zero October night both lays up eligible machines and charges exposure to unstored ones. **Negative regression:** a warm December day does neither; the calendar fallback still applies without a weather reading.

## EWL-03 - Night posting without a cash guard

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/machinery-system.ts:2530-2545` via `src/farmbench/engine/effects.ts:126-141`; tool guard `machinery-logistics.ts:1655-1666`.
- **Why it matters:** with low cash the Night pass drives cash negative while the same action through the tool is refused - one action, two rules.
- **Exact fix:** share one routine with a funds check; skip with a notice when cash is short.

## EWL-04 - Silent loss of cover

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/machinery-system.ts:2442-2474` (`layUpCoverActive`), `:2656` (skip), `:2693-2705` (generic notice).
- **Why it matters:** a failed or sold shed resumes cold-soak with no explanation; the notice text misleads.
- **Exact fix:** emit a once-per-day `LAY_UP_COVER_LOST` notice naming machine and shed with `enablingTool: 'lay_up_machine'`, and add `layUpProtective` to the status row.

## EWL-05 - Guard divergence between paths

- **Evidence class:** source-verified.
- **Location:** Night `src/farmbench/engine/machinery-system.ts:2514-2522` (skips out-of-service; skips busy silently) vs tool `src/farmbench/tools/registry/machinery-logistics.ts:1660-1675` (`MACHINE_BUSY`; no out-of-service check).
- **Why it matters:** a machine the agent can store is skipped by the automatic pass, and a busy machine is refused by the tool but skipped by the Night pass.
- **Exact fix:** one shared guard set; decide explicitly whether out-of-service machines can be stored and return the same code from both paths.

## EWL-06 - Sublinear exposure attenuation

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/machinery-system.ts:2666-2670`.
- **Why it matters:** loss is multiplied by `max(0.1, 1/(1 + exposureCount*0.25))`, so an all-winter exposed machine loses far less than the linear sum, with no published constant or test.
- **Exact fix:** publish the attenuation as a named calibrated rule with a band test, or replace it with an explicit per-year cap.

## EWL-07 - Two recovery prices

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/machinery-logistics.ts:1803-1934` (`unlay_machine`, 8,500) and `:1936-2010` (`draw_machine_from_layup`, free).
- **Why it matters:** both clear the lay-up stamps; the agent has no guidance on which to use.
- **Exact fix:** document the distinction (paid reversal vs free draw-out) in both tool descriptions, or unify them.

## EWL-08 - Static profit lens

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1034-1040` (persona `machineLens`), `:771-772` (`SOUND`/`WORN`), `:544-558` (`machineLens`), `:1950-2100` (static cold-start counterfactual).
- **Why it matters:** `horizonDays: 365` is a label; no day runs, no machine is stored, no 8,500 is charged, no cold night is applied. The lens patches condition/resale only.
- **Exact fix:** run a real 365-day arm pair with lay-up available vs disabled and publish condition, cost, exposure loss and NAV with a signed assertion; replace the persona lens with a lay-up-state transform.

## EWL-09 - Ignored args and account choice

- **Evidence class:** source-verified.
- **Location:** schema `src/farmbench/tools/registry/machinery-logistics.ts:1576-1587` vs handler `:1588-1800`; posting `:1687-1705` and `src/farmbench/engine/machinery-system.ts:2537-2542`.
- **Why it matters:** `daysUntilFreeze`/`fuelLitres` are declared but never read (silent ignore), and storage prep is booked to `repairs`.
- **Exact fix:** echo them in `ignoredArgs`, implement them, or drop them from the schema; post storage prep to a storage/overhead account.

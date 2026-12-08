# Findings and fixes — Utility tractor (75 hp)

Severity: Critical / High / Medium / Low. No Critical findings. Every location was read in the current tree; no runtime probe was performed.

---

## UT-01 — Cold-exposure condition loss has no annual exposure cap

- **Severity:** High
- **Location:** `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (`:2534-2593`), loss at `:2578-2582`; `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` (`:1525-1542`)
- **What the prompt/design claims:** "`machineColdExposureLossPct` may take up to 8% per night for at most 6 exposures a year".
- **What current source does:** the per-night loss is capped at 8% (`machinery.ts:1538-1541`), but `applyMachineColdExposure` only decays it by `1/(1 + exposureCount × 0.25)` with a floor of 0.1 and increments `coldExposureCount` without limit. No constant, branch or guard limits exposures to six per year.
- **Why it matters:** an unstored machine can lose far more than six nights' condition over a freeze season, silently eroding NAV and eventually grounding the tractor. The advertised bound is a material risk-control claim.
- **Exact fix:** in `applyMachineColdExposure`, read `exposureCount` and return the machine unchanged when `exposureCount >= 6`; export a named constant `MACHINE_MAX_COLD_EXPOSURES_PER_YEAR = 6` beside `COLD_START_UPSET_PCT`.
- **Positive regression:** a machine left unlaid for 10 freezing nights takes exactly six losses and the seventh night leaves condition unchanged.
- **Negative regression:** a laid-up machine still takes zero loss; a machine in a warm year still takes zero; the six-night machine still loses the same amounts as today for nights 1-6.
- Re-verified: `src/farmbench/engine/machinery-system.ts:2534-2611` (source-verified). The decay factor is `Math.max(0.1, 1/(1+exposureCount*0.25))` at `:2579-2582`; `coldExposureCount` is written unbounded at `:2592`. No cap constant exists anywhere in `src/farmbench` (grep for `coldExposure`). Note the claim originates in the audit prompt: `lat.md/machinery-labor.md` does not state a six-exposure cap, so the design-doc half of the claim is prompt-only; the source-side absence is confirmed.

---

## UT-02 — Automatic Night lay-up spends money without a request or a funds check

- **Severity:** Medium
- **Location:** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (`:2404-2407` for `automatic = true`; `:2457-2474` for the ledger post)
- **What the prompt/design claims:** the agent decides to lay the tractor up for winter (`lay_up_machine` posts 8,500¢).
- **What current source does:** the Night pass hard-codes `automatic = true`, so during the freeze season every idle machine with shed space is laid up and charged 8,500¢, regardless of `layUpRequested`. The post goes through `applyEffects` with no `cashCents` check (contrast `runScheduledMaintenance` at `:2658`), and the ledger model has no non-negative cash invariant.
- **Why it matters:** hidden recurring spend the agent did not authorise; in a low-cash run it can drive cash negative. It also makes the explicit tool partly redundant.
- **Exact fix:** in `applyMachineLayUp`, set `automatic` from a machine flag (e.g. `layUpRequested`) or an options field, and skip the post when `state.finance.cashCents < MACHINE_LAY_UP_COST_CENTS` with a `MAINTENANCE_DEFERRED`-style notice.
- **Positive regression:** with no request and no cash, no lay-up ledger line is posted and a notice explains why.
- **Negative regression:** a requested lay-up still posts exactly one 8,500¢ line and protects against cold exposure; the tool path still sets `layUpThroughYearIndex` so the Night pass does not double-charge.
- Re-verified: `src/farmbench/engine/machinery-system.ts:2404-2407` (`const automatic = true`) and `:2457-2474` (unconditional `applyEffects` post) (source-verified). The tool path is the contrasting guard: `src/farmbench/tools/registry/machinery-logistics.ts:1485-1491` refuses with `INSUFFICIENT_FUNDS`. Cash may legitimately go negative in this engine (`finance.cashCents` is only required to be a safe integer, `state/invariants.ts:210-214`), so this is hidden spend, not a crash.

---

## UT-03 — New-machine NAV is stamped at purchase cost while the sale quote is 25% lower

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/machinery.ts#buy_machine` (`:1147-1181`), `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (`:556-580`), `src/farmbench/engine/scoring.ts:574-577`
- **What the prompt/design claims:** "NAV and sale quote share this basis so a paper value can never exceed what the machine actually fetches" (`machinery.ts:556-564`).
- **What current source does:** for a new unit `buy_machine` stamps `resaleValueCents: costCents`; `machineSaleQuoteCents` routes through `realisticResaleValueCents` with the 0.75 haircut and hours factor. Scoring sums `resaleValueCents`.
- **Why it matters:** NAV overstates liquidation value by ~25% from acquisition until the first condition write, when it steps down. That is materially misleading for an agent reasoning about net worth.
- **Exact fix:** in `buy_machine`, stamp new units through `realisticResaleValueCents(machineDraft, 100, state.clock)` (as used units already do), or document that NAV is a carrying value distinct from the sale quote and expose both consistently.
- **Positive regression:** a new machine's `resaleValueCents` equals `machineSaleQuoteCents` on the same tick.
- **Negative regression:** the equipment ledger and purchase basis are unchanged; a used unit still mints at condition 58 and the same haircut.
- Re-verified: `src/farmbench/tools/registry/machinery.ts:1147-1149` (full-condition basis) and `:1163-1181` (`resaleValueCents: used ? realisticResaleValueCents(...) : costCents`) (source-verified). `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` at `engine/machinery.ts:1765`; `scoreFarmRun` sums `machine.resaleValueCents` at `engine/scoring.ts:574-577`.

---

## UT-04 — Over-power / over-tier implement pairing is accepted without warning

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery.ts#checkMachineConfigure` (`:896-922`)
- **What the prompt/design claims:** "`checkMachineConfigure` enforces the T1/75-hp power ceiling so an over-tier implement is refused".
- **What current source does:** only `powerHp === null || powerHp < requiredPowerHp` is refused. There is no branch for a machine far above `required_power_hp`, and catalog tier is not compared.
- **Why it matters:** the advertised guard is only a minimum-power guard; an agent may believe a mismatch was checked when it was not. No economic exploit was found.
- **Exact fix:** add an optional over-power diagnostic to `ConfigureCheck` (e.g. `overPowerHp`) and surface it in `configure_machine` data without refusing; or amend the documentation to say "minimum power only".
- **Positive regression:** a 75 hp implement on a 300 hp tractor returns `ok: true` with an `overPowerHp: 225` diagnostic.
- **Negative regression:** a 150 hp implement on a 75 hp tractor is still refused with `IMPLEMENT_INCOMPATIBLE`.
- Re-verified: `src/farmbench/engine/machinery.ts:832-922` (source-verified). The minimum-power branch is `:896-910`; the capability branch `:911-922`; the header-mount guard `:923-937`. No upper-power or tier branch exists. The cited line range is still current.

---

## UT-05 — Prompt cites module-private functions as exported symbols

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery-system.ts` `applyCalibrationConsequences` (`:1166`), `applyMachineOdometer` (`:2323`), `applyMachineLayUp` (`:2404`), `runScheduledMaintenance` (`:2614`)
- **What the prompt claims:** they are `src/farmbench/engine/machinery-system.ts#<symbol>` exports.
- **What current source does:** all four are `function` declarations without `export`; they are called by `createMachinerySystem` (`:668-680`).
- **Why it matters:** prompt drift only; capability is present and wired.
- **Exact fix:** either export the four functions or update the prompt's symbol references to `createMachinerySystem`.
- **Positive regression:** a grep for the exported symbol resolves.
- **Negative regression:** the Night pass still calls each function exactly once.
- Re-verified: all four are still non-exported `function` declarations at `src/farmbench/engine/machinery-system.ts:1166` (`applyCalibrationConsequences`), `:2323` (`applyMachineOdometer`), `:2404` (`applyMachineLayUp`), `:2614` (`runScheduledMaintenance`) (source-verified). `MACHINE_LAY_UP_COST_CENTS` is exported at `:2318`.

---

## UT-06 — `dieselQuoteCentsPerL` is in `machinery.ts`, not `fuel-pricing.ts`

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery.ts:1329`
- **What the prompt claims:** `src/farmbench/engine/fuel-pricing.ts#dieselQuoteCentsPerL`.
- **What current source does:** `fuel-pricing.ts` owns the constants and delivery math; the shared quote lives in `machinery.ts`.
- **Why it matters:** prompt drift after a module split; capability present.
- **Exact fix:** update the prompt reference (or move the function and re-export).
- **Positive regression:** the cited path resolves.
- **Negative regression:** all call sites (`observe.ts`, `scheduler/index.ts`, `inputs.ts`, `machinery-logistics.ts`) keep the same quote.
- Re-verified: `src/farmbench/engine/machinery.ts:1329` (source-verified); `fuel-pricing.ts` holds the constants and delivery math only.

---

## UT-07 — Cold-season wear multiplier is 4 in source, 2 in the prompt

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` (`:181`), used at `src/farmbench/engine/machinery-system.ts:449-451`
- **What the prompt claims:** cold-season `wearFactor` 2 versus warm 0.5.
- **What current source does:** freezing uses 4, warm 0.5.
- **Why it matters:** numeric documentation drift; the mechanic is live and harsher than described.
- **Exact fix:** reconcile the prompt/design text with `COLD_WEAR_MULTIPLIER`, or change the constant if 2 was intended.
- **Positive regression:** a test pins the freezing multiplier to the published constant.
- **Negative regression:** warm work remains 0.5 and weather multipliers are unchanged.
- Re-verified: `src/farmbench/engine/machinery.ts:181` (`export const COLD_WEAR_MULTIPLIER = 4`), consumed at `machinery-system.ts:449-451` (source-verified).

---

## UT-08 — Contractor fallback is not genuine for transport/hauling

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` (`:193`)
- **What the prompt claims:** "`hire_contractor` is a genuine fallback when it is out of service".
- **What current source does:** the tool description states that hauling and trucking bookings are recorded-only: they book crew-days and debit a locked cost but move no grain. Real field effect is limited to harvest/spray/till (and plant via a booking).
- **Why it matters:** when the tractor is out of service, the agent cannot substitute contractor capacity for its `transport_machine` role; grain movement still waits.
- **Exact fix:** either wire contractor hauling to the grain-movement settlement used by transport orders, or narrow the prompt claim to spray/till/harvest.
- **Positive regression:** an out-of-service tractor with a booked hauling contractor still moves the contracted grain.
- **Negative regression:** a spray contractor pass still posts the same product consumption and crop effect.
- Re-verified: `src/farmbench/tools/registry/machinery/hire-contractor.ts:60-64` (`RECORDED_ONLY_CONTRACTOR_SERVICES = {baling, hauling, trucking}`), `:1162-1165` (`recordedOnly` plus `nextEnablingTool: 'haul_load'`), and `:785-829` (hauling now requires a real `lotId`/`bushels` but still moves no grain) (source-verified). The tool description is at `:199`; the originally cited `:193` is stale by six lines.

---

## Enhancement pass summary

Re-verified against the current tree (source-verified; runtime not re-probed; fixed setup seed 42, current ruleset, "standard diversified farm", 365 days).

| ID | Original severity | Disposition | Note |
|----|-------------------|-------------|------|
| UT-01 | High | Confirmed | No six-exposure cap; decay floor 0.1 still allows large seasonal condition loss. The cap is prompt-only, not in `lat.md`. |
| UT-02 | Medium | Confirmed | `automatic = true`; no cash guard on the Night post. |
| UT-03 | Medium | Confirmed | New-unit `resaleValueCents = costCents`; sale quote applies the 0.25 haircut. |
| UT-04 | Low | Confirmed | Minimum-power gate only; no over-power/tier branch. |
| UT-05 | Low | Confirmed | Four functions remain module-private. |
| UT-06 | Low | Confirmed | `dieselQuoteCentsPerL` is in `machinery.ts:1329`. |
| UT-07 | Low | Confirmed | `COLD_WEAR_MULTIPLIER = 4`, not the prompt's 2. |
| UT-08 | Medium | Confirmed | Hauling/trucking remain recorded-only; line reference updated 193 -> 199. |

Counts: **8 confirmed / 0 corrected / 0 invalidated / 0 new**. No additional defect in the tractor's acquisition, wear, service, repair, lay-up, cold-exposure, sale or auction paths survived re-derivation; no finding was superseded by another canonical issue.

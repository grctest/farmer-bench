# Findings and fixes — the subsoiler (`subsoiler`)

Ranked **Critical / High / Medium / Low**. Every finding names an exact current source authority to change and a positive and negative regression scenario. All findings are **source-verified**; none rests on a runtime probe. Severity counts: Critical 0, High 1, Medium 2, Low 0. Back to the [pack index](README.md).

| ID | Severity | Status | Title |
|---|---|---|---|
| SUB-CONDITION-RELIEF | High | Open | A worn subsoiler relieves exactly as much deep compaction as a fresh one |
| SUB-DRAFT-CAPACITY | Medium | Open | Deep-rip depth/spacing charges fuel but never slows the work order |
| SUB-USED-NAV | Medium | Open | Used purchase stamps a resale NAV far below the price paid |

---

## SUB-CONDITION-RELIEF — a worn subsoiler relieves exactly as much deep compaction as a fresh one

**Severity:** High (core-loop consequence is unreal / materially misleading)
**Status:** Open
**Evidence class:** source-verified

**Claim.** `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` computes the deep-rip result from `deepRelief = deepReach * spacingFactor` alone (lines 1914–1951). It computes `conditionFactor` earlier (line 1879, from `machinePhysicsForOrder` → `machineWorkRateFactor(attachment.condition)`), but uses that factor only for surface `compactionRetention`, seedbed quality, residue retention and weed suppression — never for `deepCompaction` or `rootingDepthCm`. `src/farmbench/engine/scheduler/index.ts#conditionScalingAttachment` (lines 1014–1115) does slow a worn implement's productive hours, so the agent pays the time cost of a worn shank, yet the per-pass subsoil relief and the resulting `soilGradingQualityFactor` yield uplift (`src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor`, lines 538–547) are identical to a condition-100 unit. An agent can therefore defer repair forever and still claim full deep-compaction relief, which the prompt explicitly requires to be false ("a worn subsoiler relieves less compaction than a fresh one").

**Exact source evidence.** `crop-operations.ts` lines 1879–1880 (`conditionFactor`), 1914–1951 (`deepTill`, `deepRelief`, `deepCompaction`, `rootingDepthCm`), 1980 and 2025–2026 (both field branches persist the same values); `scheduler/index.ts` lines 1014–1023 and 1106–1115; `soil-grading.ts` lines 523–548.

**Fix.** In `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, fold the implement condition into the deep-relief term before both persist branches, e.g.:

```
const deepRelief = deepReach * spacingFactor * conditionFactor;
```

Keep the term identical at the `failed`-stand branch (line 1980) and the normal branch (line 2026). Optionally use a dedicated bounded `deepTillConditionFactor(machine.condition)` authority in `src/farmbench/engine/machinery.ts` so the relief band is published and shared with observations.

**Regression scenarios.**
- **Positive:** On identical compacted fields, a condition-100 subsoiler at 45 cm / 25 cm spacing lowers `deepCompaction` by the published `0.55 × deepReach × spacingFactor` and raises `rootingDepthCm` toward 120 cm; a condition-45 unit produces materially less relief (e.g. ≥20% smaller `deepCompaction` drop), and the later harvest's `soilGradingQualityFactor` reflects the difference.
- **Negative:** Two otherwise identical fields ripped with a fresh versus a near-grounded subsoiler must **not** end with equal `deepCompaction` / `rootingDepthCm`; a worn implement must not be able to claim full deep relief in `get_field_status` or scoring.

---

## SUB-DRAFT-CAPACITY — deep-rip depth/spacing charges fuel but never slows the work order

**Severity:** Medium (partial mechanic / material agent friction)
**Status:** Open
**Evidence class:** source-verified

**Claim.** `src/farmbench/engine/physics.ts#planOperation` derives capacity as `implementWidthM × speedKmh × baseEfficiency × shapeFactor × obstacleFactor / 10` (lines 66–78). `src/farmbench/tools/registry-work-orders.ts#planOperationCapacity` feeds it the catalog `working_width_m` (3 m) and `working_speed_kph` (5 kph) of the subsoiler (lines 625–707). The deep-rip settings validated by `planDeepTillEffect` (lines 471–547, `INVALID_TILL_SETTINGS`) reach only `machinery-system.ts#deepTillFuelUpliftPct` (fuel, lines 949–976) and `crop-operations.ts#applyFieldOperationCompletion` (soil). No depth, spacing or draft term enters `areaRateAcH` or `timeHours`. A validated 45 cm deep shank pass and a 10 cm shallow pass therefore take the same time and cover the same acres/hour; the "high draft works more slowly" lever is only the static catalog 5 kph, not the chosen depth. The agent cannot trade depth against time or window length.

**Exact source evidence.** `physics.ts` lines 66–78; `registry-work-orders.ts` lines 625–707 and 471–547; `machinery-system.ts` lines 949–1018; `catalog/data/equipment.json` subsoiler row (`working_width_m: 3`, `working_speed_kph: 5`).

**Fix.** In `src/farmbench/tools/registry-work-orders.ts#planOperationCapacity`, when `planDeepTillEffect` produced a `deep_till` effect, apply a bounded depth/spacing-derived efficiency penalty to the `implement` physics passed to `planForZoneRequest` (e.g. scale `speedKmh` or `baseEfficiency` by `1 − k × deepReach × spacingFactor`, with `deepReach = clamp((workingDepthCm−25)/20, 0, 1)` and `spacingFactor = clamp(30/spacingCm, 0.5, 1.5)`), and stamp the resulting `areaRateAcH` / `timeHours` on the work order. Publish the penalty constant beside `DEEP_TILL_FUEL_UPLIFT_MAX_PCT` in `machinery-system.ts` so time and fuel use the same reach basis.

**Regression scenarios.**
- **Positive:** On the same field, a 45 cm pass with tight shank spacing has a lower `areaRateAcH` and higher `timeHours` than a 10 cm / wide-spacing pass, while both still use the catalog 3 m width; the deeper pass also shows the existing draft fuel uplift.
- **Negative:** Caller-supplied `speedKmh` / `implementWidthM` still cannot override catalog values; a shallow `till_soil` pass keeps exactly its legacy capacity and timing.

---

## SUB-USED-NAV — used purchase stamps a resale NAV far below the price paid

**Severity:** Medium (economically misleading asset signal; not a state-corruption defect)
**Status:** Open
**Evidence class:** source-verified (arithmetic over current source)

**Claim.** `src/farmbench/tools/registry/machinery.ts#buy_machine` stamps a used unit with `fullConditionValueCents = equipment.purchase_price_cents` (900,000c), condition 58, 2,000 hours, and mints `resaleValueCents` via `realisticResaleValueCents` (lines 1162–1196). With `appraisalResaleCents` (`engine/transaction-friction.ts` lines 122–137: wear = 2,000/5,000 = 0.40, age 2 yr → 0.10, haircut 0.25) this yields `900,000 × 0.58 × (1 − 0.40 − 0.10) × 0.75 = 195,750c`, yet the agent paid 472,500c. `src/farmbench/engine/scoring.ts#navCore` then applies a further 0.75 machinery haircut (lines 780–781, 1056), so the asset adds roughly 146,812c of NAV against 472,500c cash. The catalog's published used price and the engine's appraisal basis disagree by more than 2×, and the `buy_machine` result does not disclose the minted resale value or NAV delta, so an agent comparing new versus used receives a materially misleading economic signal. This is a deliberate appraisal policy (the haircut is documented in `transaction-friction.ts`), so the defect is the undisclosed catalog/engine mismatch, not a money mint.

**Exact source evidence.** `registry/machinery.ts` lines 1162–1196 and 1281–1309; `engine/machinery.ts#realisticResaleValueCents` lines 580–595; `engine/transaction-friction.ts#appraisalResaleCents` lines 122–137; `engine/scoring.ts` lines 780–781 and 1056; `catalog/data/equipment.json` (900,000c new / 472,500c used).

**Fix.** In `src/farmbench/tools/registry/machinery.ts#buy_machine`, either (a) align the catalog `used_price_cents` in `src/farmbench/catalog/data/equipment.json` with the engine appraisal basis so the published used price reconciles to the minted resale/NAV after disclosed friction, or (b) at minimum include `resaleValueCents`, `navContributionCents` and `purchaseMinusResaleCents` in the `buy_machine` result data so the agent sees the immediate write-down. Do not change `realisticResaleValueCents` alone — it is the shared NAV/sale authority.

**Regression scenarios.**
- **Positive:** Buying a used subsoiler discloses its minted resale value and NAV contribution; an immediate `sell_machine` reconciles to that disclosed basis with one posting and a small, explained friction loss.
- **Negative:** No acquisition path may mint NAV above cash paid, and a new-versus-used comparison must show one consistent condition/hours/haircut basis rather than a hidden ~58% cliff.

---

## Resolved since prior audit

The prior report in this folder was treated as a historical lead only. Each item below was re-derived from current source; all are **source-verified resolved** and must not be re-reported as open.

| Prior item | Prior status | Current source evidence | Current verdict |
|---|---|---|---|
| COMMON-06 — `recommendationId` absent from the closed `buy_machine` schema | Open | `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS.buy_machine` includes `recommendationId`; `tools/registry-types.ts` maps `recommendation_id → recommendationId` | **Resolved** |
| COMMON-08 — lay-up a silent Night no-op | Open | `tools/registry/machinery-logistics.ts#layUpToolEntry` (`lay_up_machine`) is provider-visible with `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` / `INSUFFICIENT_FUNDS` codes and one 8,500c ledger line; Night `applyMachineLayUp` also charges once | **Resolved** |
| "Invariants only at effect/tick boundaries" | Open | `runner/dispatcher.ts` line 1620 calls `assertStateInvariants(nextState)` on post-invoke state (and `assertNoCatalogReferences`) | **Resolved** |
| F-EQ-02 — odometer live only in the realism ruleset | Open | `engine/machinery-system.ts#applyMachineOdometer` runs unconditionally every phase (call at line 671; definition line 2361) | **Resolved** |
| Deep-till settings and fuel seam unwired | Open | `tools/registry-work-orders.ts#planDeepTillEffect` emits `INVALID_TILL_SETTINGS`; `machinery-system.ts#deepTillFuelUpliftPct` charges draft burn; `crop-operations.ts` reduces `deepCompaction` for `deep_till` | **Resolved** |
| SUB-COLD-CAP — no six-night cold-exposure annual cap (prior Medium) | Open | `engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`; `engine/machinery-system.ts#applyMachineColdExposure` enforces `if (exposureCount >= CAP) return machine` (line 2643) | **Resolved** — the prompt's "Remaining caveat" note is stale relative to current source |
| SUB-USED-NAV — used purchase NAV far below price | Open (Medium) | Still present; re-derived and retained above with a corrected framing | **Still open** |

Back to the [pack index](README.md).

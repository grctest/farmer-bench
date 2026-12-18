# Stage 8 — Profit, invariants and repeatability

**Result: Not verifiable (economics and repeatability); invariants are
source-verified.**

Technical support and economic viability are reported separately, as the prompt
requires.

## Technical support (source-verified static path)

| Element | Current-source fact | Evidence class |
|---|---|---|
| Public tool / action | Full carryover loop uses `spray_field` (stamp), `scout_field`/`get_field_status` (read), `plant_field` (gate), `start_work_order`/`activate_work_order` (bind), `end_day`/`reflect` (time), `sell_spot`/`sell_direct` (graded cash). | source-verified |
| Registration / availability | All entries present once in `TOOL_REGISTRY` (`registry.ts` line 844); `TOOL_BY_NAME` throws on duplicates; phase gating and `availableToolsForState` applied; `providerVisibleTools` hides placeholders. | source-verified |
| Handler → engine mutation → Night | `agronomy.ts` 1493–1572 (daily decay), 2213–2236 (charge settlement), `crop-completion.ts` 856 (plant fitness), `yield.ts#soilMemoryYieldFactor` 381 via `agronomy.ts` 1834. | source-verified |
| State / invariants | `assertFieldChemicalState` bounds carryover 0..1; `assertStateInvariants` runs after each `runTick`; ledger balanced by `agronomy-charges.ts#settleAgronomyCharges` (crop_protection debit / cash credit). | source-verified |
| Graded settlement / NAV | Carryover lowers daily quality → biological yield → graded lot → `harvestToInventory` → sale cash and growing-crop NAV (`scoring.ts#computeNav`, `crop-valuation.ts#growingCropValueCents`). | source-verified |
| Scoring includes relevant assets/liabilities | Residue is not itself an asset/liability; its yield effect reaches `growingCropValueCents` and lot cash. No separate carryover NAV bucket exists (and none is required by the entity definition). | source-verified |

## Economic result (not verifiable)

- The declared lens `v6-herbicide-carryover-care-farmer`
  (`lifecycle-drivers-environmental.ts` lines 1804–1813) sets a care arm
  `{herbicideCarryover: 0.05}` (150,000¢ proxy) against a control arm
  `{herbicideCarryover: 0.8}` (70,000¢ proxy), wrapped in `proxyLens`.
- `lat.md/scoring.md` lines 95/101 (`committed-artifact`) state the v6 lens
  registry is separate from the 120 published counterfactuals and the committed
  `docs/reference/scripted-year-baseline.json` has no `v6-` ids. There is
  therefore **no committed carryover careful-vs-control delta**.
- No fixed-seed 365-day persona run was executed (operator constraint), so no
  `runtime-probed` cash/NAV figure is available. Generic reference profitability
  and a single seed cannot establish this entity's economics.
- Source-derived impossibility check: none. A two-season residue path is
  structurally reachable (Stage 5 arithmetic), but its profitability is not.

## Repeatability (not re-probed)

- The loop is structurally re-runnable: decay runs on all 1,460 ticks/year,
  `advancePhase` rolls the year without resetting fields, resistance streaks
  reset at year boundaries, and charge dedupe is keyed by
  `weed-pass-order:<orderId>` tags (`agronomy.ts#weedChargeOrderTag`).
- Guard paths fail safely on static evidence (Stage 7), with one destructive
  settlement path (HC-03) and one drifted hint (HC-06).
- A fixed-seed dispatcher probe was **not** performed; harness-fault-free
  terminal state is not claimed.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Invariant hub holds after every tick | `tick.ts#runTick` 116–118; `invariants.ts#assertStateInvariants` | source-verified |
| Carryover affects graded yield and cash | `crop-completion.ts` 856; `agronomy.ts` 1834; `yield.ts#soilMemoryYieldFactor` 381 | source-verified |
| Charge posts once and balances | `agronomy-charges.ts#settleAgronomyCharges` 87–106; `agronomy.ts#withWeedOrderTags` | source-verified |
| Carryover economics evidenced by committed artifact | `lifecycle-drivers-environmental.ts` 1804–1813; `lat.md/scoring.md` 95/101 | source-verified / committed-artifact (absent) — HC-05 |
| 365-day run reaches terminal state without harness faults | — | not re-probed |

**Gates:** Exposed/Reachable/Effective/Settled static pass; Observable partial
(HC-01); Executed and Repeatable/economical **not verifiable**.

## Separate results

- **Technical support:** Partially functional — all static mechanics present;
  runtime not re-probed; open findings HC-01, HC-02, HC-03, HC-04, HC-06.
- **Economic viability:** Not verifiable — no committed carryover economics
  lane and no fixed-seed persona run (HC-05).

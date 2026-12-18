# Stage 7 — Profit

**Stage verdict: Not verifiable (economic); Partially functional (technical).**

Reconcile companion seed, grazing labor, feed value, manure/nutrient return, competition, termination timing, yield and NAV; repeat plant–graze–terminate cycles and cross a year boundary. Report technical support and economic viability separately; do not lean on seed 1 or the generic reference year.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| No fixed-seed dispatcher probe was run; runtime behavior not re-probed | source-verified (operator constraint) | This audit used only source reads and a static schema import; no `bun test`, no dispatcher run, no provider call |
| Seed 1 generic reference is unprofitable | committed-artifact / historical | `CHANGELOG.md` line 162 ("seed 1 of the scripted reference is now unprofitable") and line 157 ("only seed 3 remains profitable") — dated prose, not proof of this persona |
| Persona counterfactual lenses are advisory proxies, not this seam | committed-artifact | `lat.md/scoring.md` §Evidence and counterfactual lenses; `V6_PERSONA_LENSES` are 24 environmental/mechanic lanes, not an intercrop-grazing lane |
| Seed cost is engine-priced and posted | source-verified | `engine/intercropping.ts#plantIntercrop` line 177–180; `pay()` seed debit |
| Grazing labor cost is engine-priced and posted | source-verified | `engine/intercropping.ts#grazeCoverCrop` line 340 `consumedKgHa × 0.4`; `pay()` labor debit |
| Feed value is credited at 30¢/kg with no posting | source-verified | `grazeCoverCrop` lines 398–401; `engine/intercropping.ts#pay` posts only labor; `scoring.ts#collectRawSums` line 777 |
| Manure N applied at graze and again via stored manure | source-verified | `grazeCoverCrop` lines 378–380, 402–404; `tools/registry/manure.ts#apply_manure`; `livestock-tick.ts` line 1650 |
| Competition reduces the cash crop's daily quality for ≤60 days | source-verified | `agronomy.ts` line 1846; `intercropFactor` lines 501–506 |
| Termination N, residue and forage removal are one-time and year-aware | source-verified | `terminateIntercrop` lines 438–469 |
| Replant after termination is allowed; grazing records capped at 8; rest 21 days | source-verified | `plantIntercrop` lines 171–176; `#MAX_GRAZING_RECORDS` 85; `grazing.ts#PADDOCK_REST_DAYS_REQUIRED` 68 |
| Year boundary is handled by absolute-day arithmetic | source-verified | `(clock.yearIndex - last.yearIndex) * 365 + clock.day - last.day` at `intercropping.ts` lines 236, 286, 442, 487, 502; `core/calendar.ts#absoluteRunDay` |
| NAV counts feed reserve value and inventory lots | source-verified | `scoring.ts#collectRawSums` lines 771–779 |

## Technical support (source-verified)

The **plant → graze → terminate** seam is implemented end-to-end through the public registry: all four tools are registered exactly once, provider-visible, phase-correct, reachable from the opening farm (after buying a ruminant for grazing), and route to live engine handlers that mutate persisted state, post balanced ledger entries, and are read back through `get_intercrop_status`, `get_field_status`, `get_herd_status`, and observation alerts. Rest, residual, record-cap, minimum-age, one-time-termination and year-boundary guards are implemented with absolute-day arithmetic. A second cycle is mechanically possible: `terminateIntercrop` stamps `terminatedYearIndex`, after which `plantIntercrop` accepts a new companion and resets the grazing list. Night systems (`advanceHerdForTick`, `createAgronomySystem`) consume the mutated state without a special intercrop branch, and the invariant gate checks the seam nightly.

Technical verdict: **Partially functional** — blocked at the Exposed gate for `plant_intercrop` (F-60-03) and `graze_cover_crop` (F-60-04), and economically corrupted by F-60-01 and F-60-02. A source-only audit cannot claim that a 365-day dispatcher run reaches terminal state without a harness fault; that remains **not re-probed**.

## Economic viability (not verifiable; source arithmetic only)

No persona-specific 365-day profitability artifact exists, and no dispatcher run was authorized. Generic reference profitability (seed 3 profitable, seed 1/2 unprofitable per the changelog) does not establish this persona. Source-derived arithmetic instead shows a **structural NAV-mint path**:

- A single one-day graze of a 40-acre clover field with a 60-head ruminant adds ≈ `1,500 kg/ha × 16.19 ha = 24,280 kg` of feed reserve worth `24,280 × 30¢ = 728,400¢` in NAV, while posting only `1,500 × 0.4¢ = 600¢` of labor. If the herd is not fed before the scoring instant (e.g. grazing on day 360), essentially all of that difference is an unbacked NAV increase.
- The same graze applies ≈ `14.4 kg/ha` N to soil immediately and leaves ≈ `11,657 kg` of manure in the herd that can be spread again for more N.
- Against this, the real costs are: clover seed `40 ac × 3,200¢ = 128,000¢`; competition `0.93` on the cash crop for up to 60 days; grazing labor `600¢`; termination banks 55 kg/ha N and `0.6 × residual biomass` residue with no cash cost.

Because the feed credit is roughly 1,200× the labor cost and is not ledger-backed, source arithmetic cannot support an honest "profitable/unprofitable" persona verdict — it establishes a **defect that would distort any such verdict**, not a measured outcome. Economic result: **Not verifiable**.

## Repeatability / horizon notes (source-verified)

- Absolute-day math prevents the common year-boundary bugs (rest, age, termination eligibility, termination stamps all use `(yearIndex delta × 365 + day delta)`).
- Grazing is capped at 8 records per field and 21 days rest, so a companion cannot be stripped daily; overgrazing degrades the forage ceiling and recovers after rest (`grazing.ts#restPaddockGrowth`, `#grazePaddock`).
- A field already carrying a standing `cover_mix` crop stand can be grazed without a companion seam, but that path writes to `coverGrazingHistory` rather than `intercrop.grazing`; the termination tools then have no companion to terminate (`registry/intercropping.ts#terminate_intercrop` requires `field.intercrop`), so that alternate path has no N-credit settlement through this seam.

## Gate assessment

- **Exposed** — fail (F-60-03, F-60-04).
- **Reachable / Executed** — pass.
- **Effective / Settled and durable** — fail (F-60-01, F-60-02).
- **Observable and recoverable** — pass with degradation (F-60-05).
- **Repeatable and economical** — mechanically pass; economically **not verifiable** and distorted by the mint path.

## Findings raised here

- **F-60-01 (Critical)**, **F-60-02 (Low)**, **F-60-03 (High)**, **F-60-04 (Medium)**, **F-60-05 (Low)**, **F-60-06 (Low)** — see [findings-and-fixes.md](findings-and-fixes.md).

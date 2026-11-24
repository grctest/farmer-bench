# Findings and fixes — label-compliant applicator farmer (v4)

Severity-ranked, re-derived against current source. New prompt 84 with no v1/v2 folder; overlapping v3 `sprayer-hygiene-farmer` F-04/F-05 were independently re-derived. No runtime probe was run; every finding is **source-verified, runtime not re-probed**.

## Status summary

| ID | Severity | v3 | v4 | One-line change |
|---|---|---|---|---|
| F-01 | Critical | NEW | FIXED | Standard ruleset now blocks legal-mirror cuts. |
| F-04 | High | NEW | FIXED | First-spray PLANT_BACK false violation guarded. |
| F-05 | High | NEW | PARTIAL | Standard mirror added; 4 reasons / realism-only zones remain. |
| F-06 | High | NEW | PARTIAL | Resistance helper wired elsewhere; booking gate still mode-blind. |
| F-08 | Medium | NEW | PARTIAL | Two drift helpers now called. |
| F-11 | Medium | NEW | PARTIAL | Catalog note names both rates. |
| F-10 | High | still-open | PARTIAL | Floor enforced, 2/3 profitable; seed 1 negative. |
| F-02 | High | NEW | still-open | No label table tool; document stub. |
| F-03 | High | NEW | still-open | Gate inputs absent from observation. |
| F-07 | Medium | NEW | still-open | REI override helpers unused by activation. |
| F-09 | Medium | NEW | still-open | Zoned spray books whole-field acres. |

## F-01 — Critical — FIXED

**Evidence.** `createSprayWorkOrder` now runs `checkStandardSprayBlocks` for the default ruleset and returns `LABEL_VIOLATION` with the block list before booking (`src/farmbench/tools/registry-work-orders.ts:1100-1121`). The helper reuses the legal-mirror scan (`src/farmbench/tools/work-order-label-checks.ts:382-397`). Non-legal cuts (rate, wind, drift, pollinator, stage) are still recorded, never blocking (`:1122-1124`), matching the documented Clarkson-law constraint (`:220-227`). The v3 "prices but never blocks in standard" finding is closed. **Fix.** None.

## F-04 — High — FIXED

**Evidence.** Both the zone and standard paths now derive `plantBackKnown = input.legal?.plantBackElapsedDays !== undefined` (`src/farmbench/tools/work-order-label-checks.ts:330`) and skip a `PLANT_BACK` block when no previous crop/elapsed days is known (`:357-359,368`). The whole-field `conditions` still omits `plantBackElapsedDays` when unknown (`:147-163`), so a first-ever spray no longer trips the false violation/fine. **Fix.** None.

## F-05 — High — PARTIAL

**Evidence.** Zone blocks are still gated on `rulesetId === 'realism_v1'` and `zones` (`src/farmbench/tools/registry-work-orders.ts:1074-1099`), and `BLOCKING_LABEL_REASONS` is still `{PHI, REI, PLANT_BACK, BUFFER}` (`work-order-label-checks.ts:226-227`). The fix is that the same four cuts now also refuse a `standard` whole-field spray (F-01), and legal context is derived from state/caller once (`:1070`). Rate/wind/drift/pollinator/stage/RUP cuts remain priced-only. **Residual fix.** Expand the blocking set if the persona expects stage/buffer/pollinator legality to refuse, and publish which reasons block in `lat.md/tool-domains#Work-order tools`.

## F-06 — High — PARTIAL

**Evidence.** `resistanceFactorAfterSpray`/`RESISTANCE_SAME_MODE_TRIP` (`src/farmbench/engine/application-constraints.ts:1296,1307`) now have callers in `src/farmbench/engine/agronomy.ts`, `spatial-nutrients-spray-health.ts` and `pests.ts`, so mode-of-action resistance is modeled on some paths. But the `standard` booking gate still computes `Math.min(1, (field.sprayApplications ?? 0) * 0.05)` against `SPRAY_RESISTANCE_GATE` with no product-mode concept (`src/farmbench/tools/registry/field-work.ts:139-148`), and no tool exposes mode of action. **Residual fix.** Store `modeOfAction` from the label on spray effects, accumulate a same-mode streak, and have `sprayThresholdBlock` read the published factor.

## F-08 — Medium — PARTIAL

**Evidence.** `driftComplaintRisk` (`src/farmbench/engine/community.ts:215-231`) now has a caller in `src/farmbench/tools/registry/community.ts`, and `priceSprayStopBreach` now has a caller in `src/farmbench/engine/crop-operations.ts`. `applySprayTicketDriftTerm` (`src/farmbench/engine/spray-ticket-terms.ts:167`) remains single-file/dead. Live drift complaints and standing damage are unchanged. **Residual fix.** Wire the remaining ticket helper at spray completion and apply `communityStandingMultiplier` to a priced spray/input after a complaint.

## F-11 — Medium — PARTIAL

**Evidence.** The catalog note for `herbicide-broadleaf` (`src/farmbench/catalog/data/products/crop_protection.json`) now reads "recommended rate 1.5 L/ac, engine label maximum 2.5 L/ac", so it no longer presents two equal authorities. However the engine table `CROP_PROTECTION_LABELS` (`src/farmbench/engine/application-constraints.ts:515+`) still is not exposed to the agent (F-02), so there is no single agent-facing authority. **Residual fix.** Publish the engine table as the authority via F-02 and keep the catalog note descriptive.

## F-10 — High — PARTIAL

**Evidence.** `docs/reference/scripted-year-baseline.json` enforces `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts`): seeds 2/3 profitable (+945,707c / +1,469,650c), seed 1 −478,835c. `lat.md/validity-evidence.md:11` still defers a higher calibrated floor to external data. The v3 "no profitable label-clean year / no floor" claim is obsolete for seeds 2–3. **Fix.** External calibration before any new floor; do not add an arbitrary label premium.

## F-02 — High — still-open

**Evidence.** No registered tool returns `CROP_PROTECTION_LABELS` (grep across `src/farmbench` finds only engine/tool-internal uses). `get_document` still returns `document ${id}` for any id (`src/farmbench/tools/registry/documents.ts:14-25`). The agent cannot read rate/crop/stage/buffer/pollinator/wind/resistance ceilings before ordering. **Fix.** Register `get_crop_protection_label` publishing `protectionProductLabel` + `CROP_STAGE_LADDER` + REI modes; replace the document stub with `getDocument`/`countDocumentWords`.

## F-03 — High — still-open

**Evidence.** No `distanceToWaterM`, `field.rei`, `sprayRateByProduct`, `sprayDamage` or resistance field appears in `src/farmbench/engine/observe-views.ts`; the zoned block still relies on caller-supplied `distanceToSensitiveM`/`hoursSinceApplication`/`plantBackElapsedDays` (`work-order-label-checks.ts:319-346`). Source-verified, runtime not re-probed. **Fix.** Add optional gate-input keys to observation and `get_field_status`, plus a `get_field_spray_conditions` read returning the exact `ApplicationConditions` used by the checker.

## F-07 — Medium — still-open

**Evidence.** `REI_OVERRIDE_MODES` is defined in `src/farmbench/engine/state/foundation-seams.ts:99` and `reiEntryOutcome` in `src/farmbench/engine/crop-interventions.ts:311-343`; neither has a caller in live activation (grep shows only those two files). **Fix.** Drive activation from `reiEntryOutcome` and the `REI_OVERRIDE_MODES` union; delete the duplicate inline branch.

## F-09 — Medium — still-open

**Evidence.** `resolveZoneRequest#lookupAcres` still prefers `field.zones` over `field.managementZones` (`src/farmbench/tools/registry-work-order-zones.ts:71-74`), so a realism whole-field zone id still books 40 acres for a 13.333-acre management-zone spray. Source-verified, runtime not re-probed. **Fix.** Namespace realism zone ids or prefer the namespace that supplied the id; add a test asserting inventory drawn equals zone acres.

## v3 findings closed by applied fixes

F-01 and F-04 are verified closed by the post-v3 label-gate/remediation fixes. F-05, F-06, F-08, F-10 and F-11 are partially closed. F-02, F-03, F-07 and F-09 remain open. No NEW or REGRESSED defects in v4.

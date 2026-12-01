# Post-audit remediation wave

A source-verified wave closes deduplicated findings from the plan, environmental and scenario audits. It shares state-derived authorities, makes advertised gates reachable, and renews all three audit families.

The wave is grouped into [[post-audit-remediation#Reachability and shared authorities|reachability]], [[post-audit-remediation#Settlement trust boundaries|settlement]], [[post-audit-remediation#Perception schemas and observation|perception]] and [[post-audit-remediation#Renewed analyses|renewed analyses]]. All changes keep the standard ruleset, golden shards and published lens set comparable; the regenerated reference artifact and its recomputed profit figures are recorded in [[validity-evidence]].

## Reachability and shared authorities

Wired mechanics now read one state-derived authority instead of a caller label or a dead constant.

[[src/farmbench/engine/soil.ts#runoffForField]] is the shared erosion/runoff basis used by settlement, status tools and field observation, with slope and cover derived from the field instead of hardcoded proxies. [[src/farmbench/engine/weather.ts#weatherYearFor]] and the climate-regime sequence are live, so multi-year regimes reach daily wet states; [[src/farmbench/engine/weather.ts#cropCoefficient]] scales ET by crop and stage, and the nutrient and Ky readouts publish their fallback flags. Flowering heat and heat-dome triggers were recalibrated to reachable bands, and the compound campaign now includes a wind→hail→flood→replant path with incident auto-opening. [[src/farmbench/engine/pests.ts#pestSettledValueFactor]] applies host loss bands at harvest; [[src/farmbench/engine/pests.ts#pestCropValueCentsPerAcre]] replaces the flat crop-value proxy. [[src/farmbench/engine/automation-assets.ts#sellAutomationAsset]] gives capital automation a residual sale path, and [[src/farmbench/engine/infrastructure-assets.ts#flowerCoolerStructures]] makes flower coolers buildable.

## Settlement trust boundaries

Caller-supplied economics, identities and prerequisites now fail closed against persisted state.

[[src/farmbench/engine/lender.ts#recordWarehouseReceipt]] binds collateral to stored lots, [[src/farmbench/engine/market-system.ts#depositFuturesMargin]] adds a margin top-up before liquidation, and [[src/farmbench/engine/credit.ts#lenderStandingTermFactor]] applies standing to lending terms. [[src/farmbench/engine/tax.ts#applyTaxElection]] and the co-op, CRP, EQIP, ecosystem-credit and disaster-aid paths derive cost, acreage and eligibility from persisted work orders, applications and events. [[src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents]] prices clean procedure history through one sale seam, and [[src/farmbench/engine/strip-trials.ts#stripTrialYearReady]] lets a one-year trial report in season. [[src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate]] blocks spoiled processed lots at every outlet.

## Perception schemas and observation

Provider schemas, observations and alerts now expose the gates that settlement enforces.

New typed schema keys cover combine settings, dryer targets, MRTN previous crop, reproduction identifiers, feed-safety actions and beneficial lot ids. [[src/farmbench/engine/application-constraints.ts#sprayDriftDecision]] produces a continuous hold-or-proceed spray decision, and [[src/farmbench/engine/certifications.ts#certificationRecordsComplete]] is the authority behind the sales readiness readout. Observation publishes day length, vernalization, stand GDD, ET diagnostics, Ky fallbacks, per-field trafficability, split soil-loss, regulator standing, strip-trial alerts and flock molt state. [[src/farmbench/engine/profit-opportunities.ts]] adds a safety/PPE lever so text-only agents can perceive certification and PPE prerequisites.

## Renewed analyses

The three prompt families were updated with current symbols, then re-run as source-verified renewals of their result folders.

Each renewed `findings-and-fixes.md` separates still-open findings from a resolved section naming the current closing symbol, and each stage doc carries a renewal paragraph. The plan-prompt family covers the individual entities, environmental-prompts the weather and physics lenses, and scenario-prompts the production personas. Renewals are source-only: no live provider, dispatcher probe or full test suite was run, so no renewed document claims runtime success.

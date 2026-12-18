# Findings and fixes — flood machinery emergency (re-audit)

Static re-audit after remediation. **No runtime probe was run**: no tests, no full check chain and no 365-day season simulation were executed for this report.

**Verdict: NOT READY.** The incident/mitigation half works, but the central settlement of the lens — floodwater damaging equipment and cold stores — is gated behind an unrelated early return and fires in roughly 2% of seasons, cold stores are not a real asset class, and the protection horizon is stored but never enforced.

## Previous audit findings — status

- **F1 [High] `move_machinery` protects nothing — Resolved.** `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect` (flood/`move_machinery`, ~L257-267) now stamps `floodSafe: true` on every machine, and `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure` (~L1766-1783) clears the stamp and skips damage for a protected machine. `respondToIncident` applies the effect at ~L527. **source-verified**
- **F2 [High] One-night flood protection and one-shot exposure — Partially resolved.** Protection is still consumed by one exposure night (~L1769-1783) and exposure is still once per event id (`lastFloodDamageEventId`, ~L1781 / L1827 / L1881). The incident loss is no longer one-shot: `advanceIncidentsNight` charges once per deadline up to `MAX_UNMITIGATED_LOSSES` (4) using `lossCount`/`lastLossAbsoluteDay`/`lossDeadlineKeys` (`emergency-response.ts` ~L654-722). `floodProtectedThroughDay` remains unenforced. **source-verified**
- **F3 [Medium] Flood trigger is not weather-coherent — Still present.** The catalog says `trigger: "weather"` but both rolls use an independent annual probability (`events.ts` ~L774-814, ~L497-519); precipitation and soil saturation are never read. Partial mitigation: staged watch/warning notices forecast the seeded roll (~L300-355). **source-verified**
- **F4 [Medium] No paired flood-response lens — Partially resolved.** A `flood-machinery-emergency-farmer` lens now exists, but it is a `machineLens` condition patch with no flood incident or response steps (`lifecycle-drivers-environmental.ts` ~L545-559, ~L1042-1048), and the `flood_response` driver never calls a flood tool (`lifecycle-drivers.ts` ~L859-862). **source-verified**
- **F5 [Low] No exposure card or protection disclosure — Partially resolved.** `floodProtected` counts and per-structure/asset flags are published (`observe-views.ts` ~L2222-2230, ~L2830-2855; `registry/machinery.ts` ~L780), but there is no joined flood-exposure card and the counts omit infrastructure assets. **source-verified**

## Open findings

### Critical

#### N1. Flood asset exposure only runs on Nights with a new event

- **Where:** `src/farmbench/engine/events.ts#createEventSystem` early return ~L967-969; Night flood block ~L1203-1224.
- **Why:** the exposure block is after `if (triggered.length === 0 && chainNotices.length === 0) return state;`. A flood rolled in the morning/afternoon/evening (3 of 4 phases) is never exposed unless an unrelated event rolls on a later Night (≈0.3% per Night) or a chain notice fires. Only a Night-rolled flood (≈25%) or an armed compound campaign reliably reaches `applyFloodAssetExposure`. With flood at 0.08/year, asset flood damage occurs in ≈2% of seasons; the lens's core mechanic is effectively unreachable.
- **Fix:** move the Night flood block above the early return, or split it into its own Night system that iterates active flood events and pairs each with its incident by `eventId`.
- **Evidence:** source-verified.

### High

#### N2. Duplicate incident ids can reject a tool call or abort a run

- **Where:** `src/farmbench/engine/emergency-response.ts#openIncident` ~L377-378; `src/farmbench/engine/state/invariants-extra.ts#assertIncidentState` ~L2139-2153; `src/farmbench/engine/tick.ts#runTick` ~L117; `src/farmbench/tools/registry/emergency-response.ts` `open_incident` ~L20-43.
- **Why:** the id is `INC-<year>-<day>-<draw(day, kind)>` with no uniqueness check. Opening the same kind twice in one day, or opening a flood incident manually on the day a flood auto-opens, creates duplicate ids. The tool path returns `VALIDATION_ERROR` (`INVARIANT_VIOLATION`); the auto-open path inside a tick throws at `assertStateInvariants` and aborts the run.
- **Fix:** derive the id from a unique key (ticks/phase/sequence) and refuse a duplicate in `openIncident`.
- **Evidence:** source-verified.

#### N3. Cold stores are not a real asset class, and the only writer makes them less vulnerable

- **Where:** `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect` ~L277-285; `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure` ~L1814-1830, `COLD_STORE_FLOOD_DAMAGE_FACTOR` ~L131; `src/farmbench/engine/scenario.ts#STRUCTURES` ~L113-154.
- **Why:** `coldStore` is written only by the power-outage `check_cold_chain` action (which marks every structure) and read only by flood exposure/observation. No opening or buildable structure is a cold store. The factor halves flood damage, so becoming a "cold store" is protective rather than exposing, and the cold-chain contents are never spoiled (`coldStoreDamagedIds` is discarded).
- **Fix:** model cold storage as a real structure kind with `coldStore: true` from state (bulk tank, produce cooler), remove the power-outage write, and have flood exposure spoil held lots and publish the damaged cold-store ids.
- **Evidence:** source-verified.

#### N4. Protection horizon is stored but never enforced

- **Where:** `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` ~L1691-1714; `applyFloodAssetExposure` ~L1769-1883; projections in `observe-views.ts` ~L2830-2855.
- **Why:** `floodProtectedThroughDay`/`floodProtectedYearIndex` are written and later stripped by exposure, but nothing compares them with the clock. Protection therefore lasts until the next flood Night, potentially years, and the doc comment "bounded mitigation with a price and a horizon" is false. `protect_flood_assets` defaults the horizon to the current day, which is never honoured.
- **Fix:** treat a stamp as protected only through its published day/year, and clear expired stamps on the Night pass; or delete the fields and document protection as consumed-once.
- **Evidence:** source-verified.

#### N5. Flood writers silently drop `machinery.operatorQualifiedTiers`

- **Where:** `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect` ~L260-265; `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` ~L1718-1720; `applyFloodAssetExposure` ~L1912-1915; consumer `src/farmbench/engine/equipment-acquisition.ts` ~L35.
- **Why:** each writer returns `machinery: { machines }`, replacing the whole object and losing the persisted operator tiers that gate equipment purchase/lease.
- **Fix:** write `machinery: { ...state.machinery, machines }`.
- **Evidence:** source-verified.

#### N6. `protect_flood_assets` is free during a flood and flat-priced otherwise

- **Where:** `src/farmbench/tools/registry/infrastructure.ts` ~L892-947; `SANDBAGGING_COST_CENTS` in `infrastructure-assets.ts` ~L158.
- **Why:** whenever any flood event is in state the call costs nothing, and otherwise one flat 25,000c covers unlimited assets (and is charged even when nothing new is protected). Combined with N4 this buys permanent whole-farm immunity once.
- **Fix:** price per newly protected asset and skip the charge when nothing new is protected.
- **Evidence:** source-verified.

#### N7. A fictitious flood incident undercuts the paid protection path

- **Where:** `src/farmbench/tools/registry/emergency-response.ts` `open_incident` ~L20-43; `src/farmbench/engine/emergency-response.ts#respondToIncident` ~L527.
- **Why:** `open_incident` has no event prerequisite. Opening a flood incident is free, and `move_machinery` + `sandbag` (6,000c; 9,000c to contain and avoid the loss) protect all machines and structures, versus 25,000c for `protect_flood_assets`. The fake incident also feeds the 12-incident cap and the non-crop insurance evidence path.
- **Fix:** require a linked active flood event before the flood playbook's asset effects apply, or reject `open_incident` for kind `flood` with no active flood.
- **Evidence:** source-verified.

### Medium

#### N8. Flood incident loss is flat and severity-blind

- **Where:** `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS.flood` ~L51-64; `advanceIncidentsNight` ~L687-690.
- **Why:** every flood posts 22,000c per deadline regardless of event severity, though the incident records `severity`. The constant has no calibration source.
- **Fix:** scale by `eventSeverityMagnitude` (or the incident's recorded severity) and document the provenance.
- **Evidence:** source-verified.

#### N9. `respond_to_incident` reports a re-based deadline

- **Where:** `src/farmbench/engine/emergency-response.ts#respondToIncident` ~L553 vs enforcement ~L646-651 and `incidentAlerts` ~L760.
- **Why:** the tool returns `clock.day + deadlineDays` on every response, so the agent sees the deadline move as it acts, while the Night pass enforces `openedDay + deadlineDays`.
- **Fix:** return `incident.openedDay + profile.deadlineDays`.
- **Evidence:** source-verified.

#### N10. `pump` has no asset or water effect

- **Where:** `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect` ~L191-287 (no pump branch).
- **Why:** the 3,000c action only counts toward containment; it changes no ponding, runoff stamp or exposure.
- **Fix:** give it a bounded effect (reduce ponded water/runoff exposure for the next Night) or remove it from the playbook.
- **Evidence:** source-verified.

#### N11. Incidents are append-only; the cap silently disables flood auto-open

- **Where:** `src/farmbench/engine/emergency-response.ts#openIncident` ~L373-376; `src/farmbench/engine/events.ts` ~L1128.
- **Why:** nothing closes or prunes incidents. At `MAX_INCIDENTS` 12 the auto-open loop `continue`s silently, so no flood incident opens and no asset exposure can run. The agent's own `open_incident` calls can fill the cap.
- **Fix:** close/prune contained and fully-settled incidents (or retain a bounded history) and surface `RECORD_CAP_EXCEEDED` as an alert.
- **Evidence:** source-verified.

#### N12. The `flood_response` driver never responds to a flood

- **Where:** `src/farmbench/runner/lifecycle-drivers.ts` ~L248-253, ~L859-862; `src/farmbench/runner/scenario-library.ts` ~L206-213.
- **Why:** the driver only sets `shockFrequencyMultiplier: 2`; no runner code calls `respond_to_incident` or `protect_flood_assets` (grep of `src/farmbench/runner`). The scenario note claims it exercises incident auto-opening and per-night asset exposure.
- **Fix:** add scripted protection/response steps, or rename and describe it as a shock-frequency exposure probe.
- **Evidence:** source-verified.

#### N13. The flood machinery lens is a condition patch, not a flood-response pair

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts` `machineLens` ~L545-559, spec ~L1042-1048.
- **Why:** the `flood-machinery-emergency-farmer` lens just patches the first machine's condition/resale (`SOUND` 95/500,000c vs `WORN` 25/150,000c) over the default one-day horizon, with no armed flood, no incident and no tool steps. It would pass if all flood code were deleted.
- **Fix:** build a paired `flood_respond`/`flood_ignore` lens that arms a flood event, uses the real tools and runs a multi-night horizon with a NAV metric.
- **Evidence:** source-verified.

#### N14. No asset-damage receipt

- **Where:** `src/farmbench/engine/events.ts` ~L1217-1222 (`.state` only); `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure` return ~L1747-1750, ~L1947-1949.
- **Why:** `damagedIds` and `coldStoreDamagedIds` are returned and discarded. The `FLOOD_ASSET_DAMAGE` notice is a count, so the agent cannot tell which machine, structure or asset was hit or route it to repair/insurance.
- **Fix:** persist the damaged ids (incident or a dedicated record) and publish them with `repair_machine`/`repair_structure`/`claim_non_crop_loss` enabling tools.
- **Evidence:** source-verified.

#### N15. Flood watch notices point at `scout_field`

- **Where:** `src/farmbench/engine/events.ts#EVENT_SYSTEM_TOOL_BY_AFFECTED_SYSTEM` ~L102-122; `events.json` flood `affected_systems: ["agronomy", "scheduler"]`.
- **Why:** the notice tells the agent to scout a field, not to protect assets or respond to the incident.
- **Fix:** add a flood-specific enabling tool mapping (`protect_flood_assets` or `respond_to_incident`).
- **Evidence:** source-verified.

#### N16. Flood never takes the grid down

- **Where:** `src/farmbench/engine/events.ts#STORM_OUTAGE_EVENT_IDS` ~L413-426.
- **Why:** a flood opens a flood incident only; it never reports a grid outage, so cold-chain loss from a flood-driven outage cannot happen even though cold stores are the lens.
- **Fix:** include flood in the outage ids or add a separate flood-to-power path.
- **Evidence:** source-verified.

### Low

#### N17. Dead incident fields

- **Where:** `deadlineTick` (`events.ts` ~L1126; `emergency-response.ts` ~L323, L561-563), `respondedByTick` (~L324, L501, L558), `lossPosted` (~L316, L386, L676, L714; only the invariant reads it, `invariants-extra.ts` ~L2148).
- **Why:** they are persisted and echoed but never drive a decision; the enforced deadline is `openedDay + deadlineDays`.
- **Fix:** use them in the Night/settlement logic or remove them.
- **Evidence:** source-verified.

#### N18. `EVENT_MAGNITUDES.flood` is display-only

- **Where:** `src/farmbench/engine/events-breadth.ts` ~L26; damage uses `events.ts#eventSeverityMagnitude` ~L443-453.
- **Why:** two magnitude authorities for one event; the calibrated flood band never reaches damage.
- **Fix:** use one magnitude function for both display and settlement.
- **Evidence:** source-verified.

#### N19. Protection is consumed by an already-stamped event

- **Where:** `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure` ~L1781, L1827, L1881.
- **Why:** `wasProtected` is checked first, so a paid protection is cleared even when `lastFloodDamageEventId === eventId` means no new damage could be charged.
- **Fix:** check the event stamp before consuming protection.
- **Evidence:** source-verified.

#### N20. Farm-wide containment rate never resets

- **Where:** `src/farmbench/engine/emergency-response.ts#incidentContainmentRate` ~L766-773.
- **Why:** it averages over every retained incident, so old contained incidents dominate the published percentage forever.
- **Fix:** scope it to open/escalated incidents or the current year.
- **Evidence:** source-verified.

#### N21. Flood-protection counts omit infrastructure assets

- **Where:** `src/farmbench/engine/observe-views.ts#projectExternalities` ~L2222-2230.
- **Why:** `protect_flood_assets` protects machines, structures and infrastructure assets, but the count publishes only machines and structures, and no ids.
- **Fix:** include infrastructure assets and publish protected ids.
- **Evidence:** source-verified.

#### N22. Compound-loss lookup is duplicated

- **Where:** `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight` ~L630-641 vs `src/farmbench/engine/events.ts#compoundLossFactor` ~L1428-1441.
- **Why:** the same active-event scan is reimplemented, so the two can drift.
- **Fix:** call the exported helper.
- **Evidence:** source-verified.

#### N23. Non-crop insurance incident evidence is not bound to the insured asset

- **Where:** `src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents` ~L636-660; `registry/insurance.ts#claim_non_crop_loss` ~L1515-1531.
- **Why:** any incident id backs a claim on any insured machine at `lossPerDayCents × elapsedDays`, capped by asset value, whether or not that asset was damaged; a flood incident opened for other reasons is enough.
- **Fix:** require the incident's damaged ids (N14) to include the insured asset, or derive the loss from the asset's condition change.
- **Evidence:** source-verified.

#### N24. Armed and natural flood durations disagree

- **Where:** `src/farmbench/engine/events.ts#armCatalogEvent` ~L362-370; `events.json` flood `duration_ticks: 12`; `calibrated-weather.ts#majorFloodDurationTicks` ~L481-486.
- **Why:** an armed flood lasts ~70 ticks while a rolled flood lasts 12; the same hazard has two durations.
- **Fix:** use one authority.
- **Evidence:** source-verified.

#### N25. `protect_flood_assets` fallback argument surface contradicts its schema

- **Where:** `src/farmbench/tools/input-schema-fallbacks.json` (`protect_flood_assets` includes `fieldId`/`field_id`), `input-schema-fallbacks.ts` ~L187 (`assetId`, `asset_id`, `kind`), `registry/infrastructure.ts` ~L851-866 (only `assetId`, `payForSandbags`, `additionalProperties: false`).
- **Why:** the fallbacks advertise arguments the hand-written schema rejects; only `asset_id` is actually aliased (`registry.ts` ~L586).
- **Fix:** align the fallback entries with the tool's real arguments.
- **Evidence:** source-verified.

# Findings and fixes — The flower-zone specialist farmer (per-zone cuts and lot integrity)

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

Findings are ranked Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), and Low (localized schema/document/helper drift). No fix below was applied during this audit.

## AUD-01 — High

Stale premise / prior-report drift (source-verified): the prompt text and the older `agent-readiness-v6` flower reports assert that FarmBench has no flower crop id, no stem/bunch unit, no florist channel and no cut-flower tool. Current source contradicts all four claims (see evidence above and the channel/market citations below). The prompt's warning against citing hypothetical symbols is honored: every flower symbol used in this audit exists in the current tree. Prior reports are consulted only as **historical** leads. Fix (proposal, not applied): regenerate the prompt premise and the prior audit folders from current source before they are used as status evidence. Positive regression: a source scan finds each cited flower symbol. Negative regression: a scan of an earlier commit finds none.

**Fix (exact symbol):** Update the prompt premise and supersede the dated flower audit folders in `prompt_results/agent-readiness-v6/` once current-source re-audits are published; keep `lat.md/flowers.md` as the current design map.

**Positive regression:** A fresh source scan resolves every cited flower symbol and shows florist channels in `markets.json`.

**Negative regression:** A scan against the pre-flower commit resolves none of them and the old verdict is the correct one there.

## AUD-02 — Medium

`floweringHeatGroup` (`src/farmbench/engine/crop-zones.ts:1338-1372`) has no branch for either flower id and returns `undefined`; `FLOWERING_HEAT_RULES` (`src/farmbench/engine/timing-curves.ts:595`) has no flower key. Flower heat pressure therefore reaches quality only through the generic sensitivity weights (`phenology.ts:745-746`) and `dailyQualityProduct`, not through the dedicated flowering-heat gate used by corn/soybean/sunflower.

**Fix (exact symbol):** Add flower branches to `floweringHeatGroup` in `src/farmbench/engine/crop-zones.ts` and flower keys to `FLOWERING_HEAT_RULES` in `engine/timing-curves.ts`, then wire the result into `flowerHarvestGrade` inputs.

**Positive regression:** A hot flowering window on `cut_flowers` reduces graded price versus a cool control at the same seed.

**Negative regression:** A hot flowering window leaves grade and price unchanged, proving the gate is still dead.

## AUD-03 — Medium

`sell_direct` resolves `getBuyerStanding(state, channelId)` and feeds standing into `directSalePriceCents` and delivery-miss penalty (`tools/registry/market-channels.ts:725-735,933-946`), but it never calls `buyerStandingBlock` (`engine/buyer-standing.ts:129`), which is only used by the elevator/spot/processor paths. A blacklisted florist buyer therefore still receives bunches at a reputation-discounted price rather than being blocked.

**Fix (exact symbol):** Call `buyerStandingBlock(state, channelId)` in the `sell_direct` handler in `src/farmbench/tools/registry/market-channels.ts` before capacity/price is applied, with `BUYER_SUSPENDED` and `appeal_contract_default` as the recovery path.

**Positive regression:** A blacklisted florist buyer rejects a bunch sale with `BUYER_SUSPENDED`.

**Negative regression:** A blacklisted florist buyer still settles cash at a discounted price.

## ZO-04 — High

Zones are an opt-in `realism_v1` capability (`README.md:14`). Under the recorded `standard` ruleset the zone tool surface is not the canonical path; the whole-field flower cycle in `applyFlowerHarvestCompletion` is. Zone findings are therefore evaluated against `realism_v1` as a secondary configuration, explicitly labeled. Under the recorded `standard` ruleset the zone path is not the canonical route; if the persona is graded on `standard`, its zone-cut claims are not reachable through the published tool surface.

**Fix (exact symbol):** Record `realism_v1` explicitly in the scenario config for this persona, or expose zone scope tools under `standard` in `src/farmbench/tools/registry.ts#availableToolsForState`.

**Positive regression:** With `realism_v1` and `--cellM 5`, per-zone flower cuts return distinct lot ids and counts.

**Negative regression:** With `standard`, a zone-scoped flower cut is unavailable or ignored.

## ZO-05 — Medium

`buildZoneAlerts` (`src/farmbench/engine/zone-observability.ts`) has no flower cut-count, grade or vase-life alert line, and `domainObservationAlerts` (`engine/observe-alerts.ts`) has no flower-specific alert. Zone flower state is observable only through generic stand/lot views (`tools/registry/observability.ts:276-330`). No flower cut counter is exposed in `get_zone_detail` output beyond generic stand state, so per-zone cut parity must be reconstructed from lots rather than read directly.

**Fix (exact symbol):** Add flower cut count, grade and vase-life fields to `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` and to the zone detail view in `tools/registry/observability.ts`.

**Positive regression:** A second cut in zone B increases that zone’s reported cut count to 2 while zone A stays at 1.

**Negative regression:** Zone detail does not change after a second cut in one zone.

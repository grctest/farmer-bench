# Stage 10 — Observation and alerts

**Stage verdict: Fully functional** (source-verified). `get_field_status`, `get_land_auctions`, `buildObservation`, bounded notices and deadline walls disclose the flood flag, high-value A ground, next enabling tools and deadlines. No hidden notice or invisible deadline was found.

## Persona / evidence

Seed `1`, standard ruleset/opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Gate | Public tool / action | Schema, registration, availability | Handler → engine → scheduler/Night → state/invariant → observation → settlement | Source symbol | Evidence class |
|---|---|---|---|---|---|
| Exposed | `get_field_status` / `get_land_auctions` / `get_observation` / `get_notices` / `get_drainage_risk` | orders 1.5 / 106 / 0 / paged / later; phase `*`; read-only | Read-only projections; notice paging capped (cursor/limit ≤ 200) | `tools/registry/observability.ts:498+`, `land-auctions.ts:120+`, `observe.ts`, `tool-catalog.md` | source-verified |
| Reachable | `buildObservation` | internal builder feeding `get_observation` and provider prompts | Rebuilt per round; trims to discovered context window; no hidden prerequisite | `engine/observe.ts#buildObservation` (4013+) | source-verified |
| Executed | notice cap / deadline horizon | `MAX_OBSERVED_NOTICES = 100`, `NEAR_TERM_DEADLINE_DAYS = 3`; 60-day state-backed contract/lease deadlines | Merged actionable-first notice slice; `noticeCount`/`noticesDropped` computed from same list | `engine/observe-views.ts:30, 33`; `lat.md/tools.md` | source-verified |
| Effective | lease notice/deadline alerts | `lease_notice` (enabling `give_lease_notice`) and `lease_renewal` (enabling `get_lease_status`) at day 185; rent-renegotiation expiry surfaced | A missed notice is visible before day 185; the recovery tool is named | `engine/observe-alerts.ts:783–800`; `lease-engine.ts#pendingLeaseSettlements` (1445) | source-verified |
| Effective | zone alerts | `zoneBriefingAlerts(state)` from `observe-views.ts:5034` | Emits cause-chain alerts with enabling tools in realism; empty under standard (no zones) | `engine/realism/zone-observation.ts#zoneBriefingAlerts` (45–69) | source-verified |
| Observable | flood/A ground | `get_field_status` publishes `floodRisk`, note, `soilClass: "A"`, `parcelFeatures`; `get_land_auctions` publishes `floodRisk`, `soilClass`, reserve/neighbour/window | Feature from catalog fallback even when persisted field lacks it (RB-01 mitigation) | `observability.ts:540, 600–615`; `land-auctions.ts:234–245` | source-verified |
| Observable | enabling tool integrity | `noticeEnablingTool` normalizes every hint; `validateRegisteredToolReference` rejects unknown tool names once registry names installed | Agent never follows a phantom enabling tool | `engine/observe-alerts.ts#noticeEnablingTool`; `engine/enabling-tool-integrity.ts` | source-verified |
| Settled | advisory labeling | Advisory/forecast slices carry `settlementInput: false` and disjoint ids from `settlementBasis.persistedIds` | No advisory number enters settlement or scoring | `engine/observe.ts#ADVISORY_PROJECTION_BASIS`, `#FORECAST_BASIS` | source-verified |
| Invariant | observation shape | Surface caps and basis labels checked by `tests/unit` (not run in this audit) | Source shows consistent caps/labels; no runtime claim | `lat.md/tools.md`, `engine/observe.ts` | source-verified |

## Complete trace

- `buildObservation` projects fields, notices, alerts, deadlines and opportunities into one bounded view each round. `MAX_OBSERVED_NOTICES = 100` and `NEAR_TERM_DEADLINE_DAYS = 3` are the published caps; notices are actionable-first and their ids are fully sorted; state-backed lease/notice deadlines use a 60-day horizon.
- For `river_bottom_80`, `get_field_status` resolves the catalog feature list and publishes `floodRisk: true` plus a conservative advisory note and `soilClass: "A"`. `get_land_auctions` publishes the same flood flag and the engine reserve/neighbour/window detail (`daysUntilClose`) so the agent can see when the day-250–265 rent window opens and what tool to call (`bid_on_land_auction`).
- Lease notice and renewal deadlines are emitted with their enabling tools at `lease.noticeDay`/`renewalDay` (day 185); rent-renegotiation requests published through `get_lease_status` mirror the Night settlement inputs, so the readout reconciles to rent posting. Zone briefing alerts add cause chains under realism and are empty under standard (preserving bit-identical standard observations).
- All enabling-tool hints pass through `noticeEnablingTool`/`validateRegisteredToolReference`; advisory numbers are labeled and excluded from settlement. Rejection codes are specific (`UNKNOWN_FIELD`, `UNKNOWN_ID`, `UNKNOWN_AUCTION`) and non-destructive.

## Findings for this stage

None. The catalog fallback in `get_field_status` means the agent still sees `floodRisk: true` even after RB-01; the divergence is with persisted state, not with the observation surface.

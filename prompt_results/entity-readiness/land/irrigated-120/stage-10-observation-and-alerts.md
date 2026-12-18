# Stage 10 — Observation and alerts

**Stage verdict: Fully functional (with caveat F1).** Both land reads disclose A+ soil and `irrigation_pivot`, observation builds deadline/notice/alerts with enabling tools, and zone briefings are published under `realism_v1`. The engine field's missing `parcelFeatures` is still a state/observation split.

## Persona / evidence

Seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days. Source-verified; no runtime probe.

## Complete trace

- **Public tools:** `get_field_status` (1.5, `*`), `get_land_auctions` (106, `*`), `get_lease_status` (1894), `get_observation`/`get_notices`, `get_nav_breakdown` (6.6), `get_crop_guide` (7.5), `get_zone_detail`.
- **Registration / availability:** all reads phase `*`, no domain prerequisite; read-only tools excluded from dry-run wrapping (`tool-domains.md#Dry run`); provider schemas narrowed to identity/filter/paging keys plus `include_zones`.
- **Handler / projection:** `get_field_status` resolves `catalogParcel?.features ?? field.parcelFeatures` and publishes `soilClass`, `parcelFeatures`, `floodRisk`/`programEligible` flags, `fieldWaterBudget`, `trafficabilityReason`, `weedRisk`, `landRightsAdvisory` (advisoryOnly, noLedgerPosting) — `observability.ts:536–639`. `get_land_auctions` publishes soil class, features, engine reserve and neighbour preview — `land-auctions.ts:229–269`.
- **Observation builders:** `observe.ts#buildObservation` and `observe-views.ts`; `observe-views.ts#MAX_OBSERVED_NOTICES = 100`, `#NEAR_TERM_DEADLINE_DAYS = 3` (30,33); deadline merge at 5110–5129 keeps near-term obligations/scheduled items and named deadlines; notices capped/truncated at 5225–5229.
- **Lease/alerts:** `observe-alerts.ts:783–800` pushes `lease_notice` at `lease.noticeDay` (enabling tool `give_lease_notice`) and `lease_renewal` at `lease.renewalDay` (enabling tool `get_lease_status`); `get_lease_status#leaseNoticeStatus` publishes notice recurrence and missed status. `enabling-tool-integrity.ts#validateRegisteredToolReference` checks notice tool references against provider-visible names, so hidden/invalid enabling tools fail closed.
- **Zone alerts:** `zone-observation.ts#zoneBriefingAlerts` called by `observe-views.ts:5034`; `criticalWakeAlerts` interrupts multi-day sleep only for critical zone/pen or withdrawal alerts; absent zone seams yield empty slices (standard bit-identical).
- **Persistence / ledger / NAV:** reads are pure; no caller-supplied soil class, price or reserve label is accepted. `get_nav_breakdown` reconciles `computeDetailedNav` with basis labels.

## Evidence matrix

| Claim | Source | Class |
|---|---|---|
| A+ class and pivot feature disclosed by both reads | `observability.ts:540,600,604`; `land-auctions.ts:234–245` | source-verified |
| Notice/deadline caps and 3-day horizon | `observe-views.ts#MAX_OBSERVED_NOTICES/#NEAR_TERM_DEADLINE_DAYS` | source-verified |
| Lease notice/renewal alerts with enabling tools | `observe-alerts.ts:783–800` | source-verified |
| Zone briefings under realism, standard neutral | `zone-observation.ts#zoneBriefingAlerts`; `observe-views.ts:5034` | source-verified |

**Findings:** F1 (High, state/observation split). No hidden-notice or invisible-deadline finding.

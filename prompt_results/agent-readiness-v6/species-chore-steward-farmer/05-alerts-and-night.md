# 05 Alerts and Night effects — Partially functional

Evidence class: **source-verified** (caller grep-verified).

| Tool/schema | Registration | Handler/helper | Mutation | Night caller | State | Observation | Ledger | file:symbol | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| `speciesChoreAlerts` (internal) | n/a | due when `now>=last+interval` (or immediately if never done); missed alert at ≥2 intervals; neglected + yard-siting + pen-cleaning alerts | none | n/a | reads `speciesDetail`, care neglect | merged into observation alerts (`observe-views.ts:3394`) and `speciesChoreView` | none | `species-husbandry.ts#speciesChoreAlerts:657`, `#speciesChoreProjection:771` | Partial — projection slice(0,8) |
| `advanceSpeciesChoresNight` | n/a | night-phase gated; litter -2, <40% −2hp; brooder expiry at interval (detail field) or out-of-band −1hp; missed notices; floor-egg aging; egg cold-chain grade step-down | herd health/detail, inventory egg grades, notices (`uniqueNoticeId`) | **live**: `labor-system.ts#runNightDomainPasses:845` (after herd-work, before incidents/contractor) | persisted herd/inventory | `SPECIES_CHORE_MISSED`, `FLOOR_EGG_DEGRADED`, `EGG_COLD_CHAIN`/`EGG_STALE` notices | none directly (health/inventory effects flow to NAV via herd value) | `species-husbandry.ts#advanceSpeciesChoresNight:928`, `labor-system.ts:818-856` | Pass for decay/expiry; Partial for notices |

Caller verification (**source-verified**): `runNightDomainPasses` is called on **both** paths in `createLaborSystem` — owner-only (`state.labour===undefined`, :931-938, night only) and hired-crew (:1425 per grep). So the historical "no live caller" risk is closed; lat `finance-night#Night and work-order wiring` agrees.

Gaps: missed-chore Night notices fire only on exact interval multiples (`daysSince % interval === 0`; `collect_eggs` at exactly 1 day, :986-990) — a chore missed by a non-multiple day gets the alert-surface due/missed rows but no Night notice that day. Floor-egg patch runs even for unregistered layers (detail undefined branch :944-948) — good. Brooder expiry clears `speciesDetail.brooderTempC` but not top-level `herd.brooderTempC` written by the chore (see stage 04). Observation truncation: alerts list is capped downstream (`buildObservation` slices); projection cap 8 is the binding constraint for a large steward farm (F3).

# Stage 10 — Observation and alerts

**Verdict: Fully functional (with a localized display gap noted).** The program-eligibility flag, conservation enrollment deadline/enabling tool, soil/trafficability/drainage state and zone alerts are disclosed through the public reads and the observation builder. Evidence: source-verified. Persona: seed `1`, standard, 365 days; runtime not re-probed.

## Complete trace

| Gate | Symbol / path | Registration | Handler → mutation | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Exposed | `get_field_status`, `get_land_auctions`, `get_programs`, `get_observation`, `get_lease_status` | observability 1.5, land-auctions 106, observe 30, observe 0, leases 1894; phases `*` | read-only | none | — | — | `observability.ts:495`; `observe.ts#get_programs:1304`; `land-auctions.ts:124` | source-verified |
| Effective | program-eligibility flag | — | `get_field_status`: `parcelFeatures = catalogParcel?.features ?? field.parcelFeatures`, emits `programEligible:true` + `parcelFeatures` | — | agent sees the flag even if field state lost it (catalog fallback) | — | `observability.ts:537–615` | source-verified |
| Effective | auction conservation disclosure | — | `get_land_auctions` emits `soilClass`, `parcelFeatures`, `programEligible`, flood note | — | — | — | `land-auctions.ts:229–271` | source-verified |
| Effective | conservation use (CRP enrollment) | `get_programs` lists `crp:` applications, parcels, contract length, payment month/day, annual cap, `crp_rental` deadline with `enablingTool:'enroll_crp'` | — | — | deadline + enabling tool visible | — | `observe.ts:1375–1407` | source-verified |
| Effective | CRP rental deadline in observation | `buildObservation` → deadline slice | `dayDeadline('crp:rental','crp_rental', crpPaymentDay(), 'enroll_crp')` when a `crp:` application exists | — | deadline surfaced in prompt | — | `observe-alerts.ts:1014–1015`; `lat.md/tools.md#Observations` | source-verified |
| Effective | lease-notice alerts | renewal notice at day 185 | `LEASE_RENEWAL` notice names `request_rent_renegotiation` on missed notice; `get_lease_status` publishes pending crop-share/flex settlements | — | specific codes + enabling tools | — | `lease-engine.ts:1685–1701`; `leases.ts:1894–2112` | source-verified |
| Effective | `zoneBriefingAlerts` | `observe-views.ts:5034` | cause chains with `enablingTool`, empty when no zones | — | zone alerts in observation | — | `zone-observation.ts:45–69` | source-verified |
| Effective | bounded notices / near-term deadlines | `buildObservation` | `MAX_OBSERVED_NOTICES = 100`, `NEAR_TERM_DEADLINE_DAYS = 3` | — | actionable-first notice slice; 8 critical alerts | — | `observe-views.ts:30,33,5128,5225–5229`; `observe.ts#buildObservation` | source-verified |
| Effective | enabling-tool integrity | — | `noticeEnablingTool`/`validateRegisteredToolReference` normalize hints to registered names | — | no phantom tool hints | — | `lat.md/tools.md#Tool contracts and perception`; `enabling-tool-integrity.ts` | source-verified |
| Recoverable | CRP breach notice | Night | `CRP_BREACH` notice mapped to `enroll_crp` | — | visible breach + enabling tool | fine/clawback | `observe-alerts.ts:4480`; `transfers-night.ts:404–417` | source-verified |

## Noted display gap (folded into CRP-01, not a separate finding)

`get_field_status` does **not** carry a `conservationUse` / CRP-enrollment badge on the field card; conservation use is disclosed only through `get_programs` and the `crp:rental` deadline. An agent grounding only on the field status could plant a cash crop without seeing the restriction until Night. Fix: add a `conservationUse` field to the `get_field_status` row from `programsState.applications`/lease `conservationRestriction`, with `enablingTool:'enroll_crp'`. Positive regression: an enrolled strip's status shows `conservationUse:'CRP_COVER'`; negative: a non-enrolled field stays neutral.

## Evidence matrix

| Claim | Source | Class | Verdict |
|---|---|---|---|
| `get_field_status` / `get_land_auctions` disclose `program_eligible` | `observability.ts:612–614`; `land-auctions.ts:242–244` | source-verified | Pass |
| `buildObservation` + `MAX_OBSERVED_NOTICES` + `NEAR_TERM_DEADLINE_DAYS` | `observe-views.ts:30,33`; `observe.ts#buildObservation` | source-verified | Pass |
| Lease-notice alerts and `zoneBriefingAlerts` disclose prerequisites/enabling tools | `lease-engine.ts:1685–1701`; `zone-observation.ts:45–69` | source-verified | Pass |
| Conservation use and CRP deadline disclosed with next enabling tool | `observe.ts:1375–1407`; `observe-alerts.ts:1014–1015,4480` | source-verified | Pass (via programs, not field status) |
| No hidden notice / invisible deadline | enabling-tool integrity + deadline slice | source-verified | Pass (with display gap above) |

## Findings

- No standalone finding; the field-card conservation-use omission is captured as a fix item under **CRP-01** in `findings-and-fixes.md`.

## Resolved since prior audit

- Field and auction reads now publish soil class and parcel features (catalog fallback), so the flag is no longer hidden from the agent even though the persisted field lost it (LAND-A).

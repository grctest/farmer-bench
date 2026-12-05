# 01 Orientation — Fully functional (source gates)

Evidence class: **source-verified**.

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | file:symbol | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| `get_land_enterprise_status` `*` readOnly | `landEnterpriseToolEntries` order 160, operations | returns `landEnterpriseStatusView(state)` verbatim | none | n/a | enrollments, fields | full view (below) also in `buildObservation` via `observe.ts:547,636` | none | `tools/registry/land-enterprises.ts:124-139`, `engine/land-enterprises.ts#landEnterpriseStatusView:652-679` | Pass |
| `get_observation` | observe | `landEnterpriseStatusView` + `landEnterpriseAlerts` in alert stream | none | n/a | same | alerts merged `observe-views.ts:3397`; breach notice maps to `enroll_land_enterprise` enabling (`observe-alerts.ts:3313` grep) | n/a | `observe-views.ts:3397`, `land-enterprises.ts#landEnterpriseAlerts:565` | Pass (source) |
| `get_profit_levers` (`land_enterprise` lever) | profit-levers entries | `profit-opportunities.ts` lever id `land_enterprise`, tool `enroll_land_enterprise`, relevance via `landEnterpriseOpportunityRelevance` | none | n/a | fields/enrollments | lever visible pre-enrollment (relevance 30 if plantable field exists) | none | `profit-opportunities.ts:212,584,789` (grep); `land-enterprises.ts:707-719` | Pass |

Status payload is **not** counts-only (contrary to the prompt's probe question): it returns full `enrollments` (with duties, payment, expiry), `alerts`, `bands` (rate, restrictsCropping, notice, clawback share, duty/payment due days, `paymentAuthority:'enrollment'`), `validKinds`, per-enrollment `clawbackPreviews`, and `enrolledAcresByField{croppableAcres}` — **source-verified**. Duty codes are discoverable here (`bands[].notice` = duty code: `'Easement Stewardship'` / `'Hunting Lease Safety'`), which stage 04 needs. Caveat: `croppableAcres` in the view uses enrollment acres even for hunting leases (no restriction) — read the band's `restrictsCropping` alongside; and `paymentDueDay` (30/60) is published but payment actually posts at enrollment (stage 02, Low drift in F6).

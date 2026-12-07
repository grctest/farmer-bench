# Stages 9–10: NAV/value/removal and alerts/observation

Fixed setup: seed 42 · current ruleset · opening "standard diversified farm" · horizon 365 days.
Runtime: not re-probed. **source-verified**.

## Stage 9 — NAV, value and removal

| Item | Detail | Source (file:line) |
|---|---|---|
| block value | `max(1, round(acres×600_000×costFactor))` | `perennial-blocks.ts:251-264`; profile `:165` |
| structure | `PERENNIAL-<field>`, condition 100, resale = value | `:401-408` |
| NAV structures | full basis once `fullResaleValueCents` stamped | `scoring.ts:276-283,584-590` |
| NAV write-down | condition loss enters `environmentalQuality` | `scoring.ts:286-298,368-372,700-722` |
| removal | `removeBlock`; salvage = worn `resaleValueCents` (no age term) | `:1207-1213` |
| ledger | `cash` debit / `equipment` credit once | `:1236-1248` |
| structure deletion | exactly `blockStructureId(fieldId)` | `:1255-1257` |
| generic wear | −0.5 condition per 30 days for every structure | `finance/structure-wear-night.ts:15-32` |

Trace: the same basis reconciliation as the cherry entity applies. Removal credits exactly the worn
resale of the one structure and deletes it; there is no age term in salvage. Documentation claim
"salvage is age-based" is **not reproduced**: current text says "no age adjustment"
(`registry/perennial-blocks.ts:442`), and no such claim remains in `lat.md/crops.md`.

**ST-06 (Medium, tracked caveat):** generic structure wear erodes the block ~6%/year while the
ledger keeps the full establishment cost; NAV only equals resale through a second bucket. Same fix
as cherry CH-06.

## Stage 10 — Alerts and observation

| Item | Detail | Source (file:line) |
|---|---|---|
| prune/thin alerts | `perennial:prune|thin:<field>`, enabling tools | `perennial-blocks.ts:1425-1454` |
| severity | late>30 escalates (prune high, thin medium) | `:1433,1448` |
| harvest alert | `perennial:harvest:<field>` after thin end | `:1504-1515` |
| payback alert | `perennial:<field>:payback` when realizable ≤ establishment | `observe-alerts.ts:1007-1035` |
| observation | `perennialBlock` age/load/stamps/next tool | `observe-alerts.ts:3033-3048` |
| wiring | alerts pushed into observation view | `observe-views.ts:3401-3402` |

Trace: for strawberry `yearsToBearing` reaches 0 in year 0 after establishment, so the payback alert
only fires when `realizableCents <= establishmentCents`; per acre 1,540,000¢ > 600,000¢, so it does
not fire (the provisional haircut is not applied in this comparison, reinforcing ST-D). Alerts carry
windows, next open day/year and enabling tools. ST-C (`nextTool` before bearing) applies only to the
establishment day.

**Stages 9–10 verdict: functional; NAV caveat and the payback/haircut inconsistency remain.**

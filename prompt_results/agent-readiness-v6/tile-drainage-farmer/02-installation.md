# 63.2 Installation
| tool/schema | registration | handler | mutation | Night caller | state | observation | ledger/NAV | file:symbol | evidence | gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `install_tile` fieldId/field_id, spacingM, depthM, drainageCoefficientMmPerDay, fractions | field_work phase **`*`** order19 field-work.ts:1259; generated schema | field-work.ts:1265-1399 → `installTile` | new drainage seam (fractions from caller/defaults) | n/a sync | `field.drainage{tileInstalled,tile}` | result system/cost | structures debit/cash credit 95,000c/ac; cash=cash−cost (not ledger balance) | `tile-drainage.ts#installTile:161`, `#validateTileSystem:95`, `#tileInstallationCostCents:143` | source-verified | Partial |

Verified: already-tiled refusal, frozen soil (temperatureC≤0) refusal, bounds spacing5–60/depth0.3–3/coeff1–50 (TD-01), fractions 0–1 validated, cash gate before ledger, aliases fieldId/field_id.
Defects:
- N63-1 (High, economic exploit): cost fixed at DEFAULT 95,000c/ac regardless design (field-work.ts:1307 forces default installCost; tileInstallationCostCents uses system.installCost) — coefficient 50mm/d (4.2× default drainage) costs same as 1mm/d. Spacing/depth affect nothing except validation. Caller chooses max coefficient freely.
- N63-2 (Medium): caller-supplied wetSpotFraction/waterwayFraction/tileCondition/waterwayCondition overwrite any existing drainage fractions (handler builds fresh seam :1374-1385, defaults 0/0/1/1) — agent erases wet spots/sets perfect condition free; also drops existing outletControl/assetServiceFactor/pondDepth on reinstall-path fields (already-tiled refused, so only untiled seams affected).
- Phase drift (Low): registry `*` lists tool in Night/Reflection via availableToolsForState, but dispatcher blocks mutations in non-interactive Night (dispatcher.ts:1207-1227 PHASE_NOT_ALLOWED) — listing ≠ callable. Contrast other M/A/E tools.
- cash updated as cash−cost (:1367) not accountBalanceCents(ledger) unlike siblings — preserves any pre-existing cash/ledger divergence (invariant would catch at commit).
Verdict: **Partial**.

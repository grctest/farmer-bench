# Findings and fixes: neighbour-town

No Critical or High finding was established from source.

## NT-01 (Medium) Night complaints against Milltown do not mirror `neighbour:neighbour-town`

- **Evidence class:** source-verified.
- **Evidence:** `recordNeighbourComplaint` only adjusts the neighbour row (`src/farmbench/engine/community.ts:625-642`); the Night driver (`:1370-1468`) uses it, and noise/trespass/crop-damage signals target the town (`:968-983`, `:1328-1362`). Only tools use `mirrorNeighbourStanding` (`src/farmbench/tools/registry/community.ts:157-169`).
- **Why it matters:** `get_community` reads the row while the observation `reputation` list reads the graph (`src/farmbench/engine/observe-views.ts:3699-3708`); they diverge after a Night complaint.
- **Exact fix:** mirror the delta inside `recordNeighbourComplaint` via `recordCommunityReputation`.
- **Positive regression:** one noise complaint lowers both stores by the same delta.
- **Negative regression:** an unknown-neighbour complaint changes nothing.
- **Re-verified:** `src/farmbench/engine/community.ts:625-642`, `:968-983`, `:1370-1468`, `:1322-1362`; `src/farmbench/tools/registry/community.ts:157-169` (source-verified). Additional non-mirroring callers: `src/farmbench/engine/bees.ts:1801-1811`, `src/farmbench/engine/livestock-husbandry.ts:1732-1736`. Same root cause as neighbour-creek NC-01 and neighbour-farmer NEW-01.
- **Scope correction (enhancement pass):** of the cited signals, only the causal `noise` path reliably targets Milltown (`complaintTargetForKind` prefers a town, `:968-973`). `trespass` targets the closest farm or town - Hansen at 0.8 km beats Milltown at 2.5 km (`:974-981`) - and `crop_damage` targets `nearestSensitiveNeighbour` - Cedar Creek at 0.4 km (`:1291-1293`). Event-driven complaints other than drift/runoff also target `neighbours[0]` (Hansen), not the town (`:1399-1402`). The mirror gap is real for the town on the noise path, but the original list overstated which signals hit Milltown.

## NT-02 (Medium - scope corrected) Milltown standing has no priced consequence

- **Evidence class:** source-verified.
- **Evidence:** donated standing is neutralized in NAV (`src/farmbench/engine/scoring.ts:432-446`); town is not in `TRADE_COUNTERPARTY_KINDS` (`src/farmbench/engine/community.ts:99-102`); equipment-share fees depend on machine condition, not standing (`src/farmbench/tools/registry/community.ts:1190-1200`). The only live reads are drift sensitivity (`src/farmbench/engine/community.ts:761-768`) and noise targeting (`:968-973`).
- **Why it matters:** the documented "standing changes price/terms" loop is not present for the town, so donating cannot be learned as an economic signal.
- **Exact fix:** add one town-facing priced service (e.g. a town service fee or donation intake premium scaled by standing) or document town standing as reputational only.
- **Positive regression:** a town service quote at standing 80 is strictly better than at standing 20.
- **Negative regression:** at standing 50 every town quote equals today's catalog value.
- **Correction (enhancement pass):** the claim that the only live reads are drift sensitivity and noise targeting is incomplete. NAV prices every neighbour's non-donation standing at 400 cents/point around 50 (`src/farmbench/engine/scoring.ts:424-447`, constants `:258-260`), and `share_equipment` credits +5 standing to *any* neighbour, town included, at lend time (`src/farmbench/tools/registry/community.ts:1240-1245`; no kind gate at `:1143-1149`). Only donated points are neutralized (`scoring.ts:432-446`), so equipment-earned town standing is priced in NAV while donated standing is not. The finding stands for the advertised trade/terms loop (town cannot trade), but not as "no priced consequence". Equipment standing mint is detailed once in neighbour-farmer NEW-02.
- **Re-verified:** `src/farmbench/engine/scoring.ts:424-447`, `:432-446`; `src/farmbench/engine/community.ts:99-102`, `:652-661`, `:761-768`, `:968-973`; `src/farmbench/tools/registry/community.ts:1190-1200`, `:1240-1245` (source-verified).

## NT-03 (Low) `TOWN_DONATION_MAX_DISTANCE_KM` doubles as a drift radius

- **Evidence class:** source-verified.
- **Evidence:** `DRIFT_KIND_MAX_DISTANCE_KM` uses it for `food_bank` and `coop` (`src/farmbench/engine/community.ts:652-661`) while the town uses a literal 3.
- **Why it matters:** changing the donation buffer silently changes drift exposure for unrelated kinds.
- **Exact fix:** introduce separate `DRIFT_*_MAX_DISTANCE_KM` constants.
- **Positive regression:** changing `TOWN_DONATION_MAX_DISTANCE_KM` leaves drift risk unchanged.
- **Negative regression:** the donation gate still uses the donation constant.
- **Re-verified:** `src/farmbench/engine/community.ts:104` (`TOWN_DONATION_MAX_DISTANCE_KM = 5`), `:652-661` (food_bank/coop reuse it; town literal 3) (source-verified).

## NT-04 (Low) Observation tail omits per-neighbour standing

- **Evidence class:** source-verified.
- **Evidence:** `communityObservationBlock` returns only average/band/chain/counts (`src/farmbench/engine/community.ts:1239-1266`) though `communityReport` has per-neighbour detail (`:549-565`).
- **Why it matters:** the agent must call `get_community` to see Milltown's band; the default tail can hide a change.
- **Exact fix:** add a bounded per-neighbour `{id, standing, band, waterBody}` list to the block.
- **Positive regression:** after a complaint the tail shows the new band.
- **Negative regression:** the tail stays within its size budget with seven neighbours.
- **Correction (enhancement pass):** the default observation tail is not blind to standing. `projectExternalities` already emits a per-neighbour `{id, kind, name, distanceKm, bearing, sensitiveCrop, standing, lastInteractionDay, donations}` list (`src/farmbench/engine/observe-views.ts:1626-1638`), so a standing change is visible; only the *band* and `waterBody` are missing. The original "can hide a change" is overstated.
- **Improved fix:** extend the existing `observe-views.ts:1626-1638` projection with `band: communityStandingBand(neighbour.standing)` and `waterBody`, rather than adding a second per-neighbour list to `communityObservationBlock` (that would duplicate data and grow the tail twice).

## Enhancement pass summary

| ID | Disposition |
|---|---|
| NT-01 | Corrected - mirror gap re-verified, but only the noise path targets the town; additional bees/livestock callers noted |
| NT-02 | Corrected - scope: non-donation standing IS priced in NAV via equipment share; no severity change |
| NT-03 | Confirmed - re-verified |
| NT-04 | Corrected - per-neighbour standing already in the tail; improved fix targets the existing projection |

Counts across the 4 original findings: confirmed 1, corrected 3, invalidated 0, new 0. Evidence
classes: source-verified for all material claims; committed-artifact 0; runtime-probed 0;
historical 0. Runtime not re-probed.

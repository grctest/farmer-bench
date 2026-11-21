# Stage 4 — Curing and baling

Agent goal: `advanceForageNight` on the `forage` stream, rain/spoilage on `forage.spoilage`, and `baleForage` minting a provenance lot plus an ordinary `hay` inventory lot.

## Intended behavior (design intent)

`lat.md/crops.md#Forage enterprise`: `advanceForageNight` "cures windrows on the `forage` stream, spoils stored lots on `forage.spoilage`". `lat.md/crop-operations.md#Hauling and storage` and `#Quality grading` cover spoilage and grade effects. `lat.md/simulation.md#Tick ordering` and `lat.md/labor-system`-adjacent docs require nightly settlement on owner-only farms. `lat.md/crops.md#Forage enterprise` says `baleForage` "mints a provenance lot and an ordinary `hay` inventory lot so existing ration paths consume it without a parallel feed economy".

## What works now (verified seed 1)

- **S2 remains FIXED:** `advanceForageNight` is called in `src/farmbench/engine/labor-system.ts#runNightDomainPasses:535-546` on both owner-only (`:595`) and hired (`:927`) night paths. Windrows cured across nights with real seeded weather: seed 1 day-1 cut went moisture 71 → 77 → 84 → 90 with rainHits 0 → 1 → 2 → 3 → 4 → 5 (`src/farmbench/engine/forage.ts#advanceCuring:267-295`).
- **S5 FIXED:** spoilage now has real economic effect. `src/farmbench/engine/forage.ts#advanceForageNight:320-355` rolls `uniform(seed, 'forage.spoilage', ...)` (`:323-329`), computes a moisture-scaled daily loss rate (`:330-332`), and calls `consumeInventoryQuantity(inventory, held.id, lossKg)` (`:342-344`), reducing both `lot.quantityKg` and the linked inventory lot. Verified: a 201,080 kg barn-stored lot fell to 200,868 kg over four nights with matching inventory reduction; `FORAGE_STORAGE.field` advertises 4%/month vs `barn` 0.5%/month (`:68-73`).
- **S8 partial fix — salvage baling:** `baleForage` (`:394-505`) now permits a non-`ready` windrow when `rainHits >= 2 || qualityPct <= 60` (`:408-412`) at a 0.5 quantity/value factor (`:427`, `:440`), so a rain-ruined cut is no longer a permanent dead end. Verified: a day-1 cut with 5 rain hits and quality 57 baled into a 197,552–201,080 kg lot with `valueCentsPerKg: 6`.
- **Bale mints both lots:** `src/farmbench/engine/forage.ts:443-504` creates a `FORAGE-...` provenance record and an `L-FORAGE-...` inventory lot with `productId: 'hay'` (or `'silage'` for `corn_silage`), kg quantity, `valueCents`, and a full `storageQuality` block. Verified in inventory.
- **F1 (NEW, High) — silent bale no-op.** `applyForageWorkOrderCompletion` (`:508-561`) calls `baleForage` and returns state unchanged when it fails; `baleForage` returns `PREREQUISITE` when the windrow is neither `ready` nor salvageable (`:411-412`). The scheduler still marks the work order `complete`. Verified: bale scheduled on day 2 with windrow `{moisture 71, quality 92, rainHits 0, status 'curing'}` → `WO-002.status:'complete'`, `lots: 0`, no `bale`/`forage` notice emitted, windrow still `curing`. The agent loses that cutting opportunity with no feedback; it must wait until `rainHits >= 2` or quality ≤ 60 (or moisture ≤ target) before scheduling bale.

## What is broken or missing now (current source)

- **F1:** as above — `baleForage`'s failure is swallowed by `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion:552-560`, and `src/farmbench/engine/crop-completion.ts:1172` cannot help because the work order is a `forage_field` effect handled only in `src/farmbench/engine/crop-operations.ts:910-926`.
- **S8 residual:** the salvage threshold depends on rain hits that accrue at Night, but the bale work order completes during daytime phases before that night's cure. An agent that bales as soon as the crop is cut gets the silent no-op above; only a later, rainier bale succeeds. No forecast/window advice is published (see stage 3).
- **Book price vs output price mismatch:** `baleForage` prices quality at 6¢/kg for a rain-ruined lot (`src/farmbench/engine/forage.ts:423-431`) while `sell_forage` sells at 18¢/kg (stage 6). The provenance value and cash revenue disagree by 3× for low-quality hay.

## Exact fixes

- Make a failed bale observable: change `applyForageWorkOrderCompletion` (`src/farmbench/engine/forage.ts:552-560`) to append a `FORAGE_BALE_BLOCKED` notice (via the same notice helper used in `forageAlerts`) with `reason: baled.code` when `baleForage` fails, and either leave the work order `active`/`proposed` or emit a `needs_reschedule` result so the agent can retry.
- Publish a `salvageEligible` boolean and `cureAdvice` that names the salvage rule in `manage_forage status` (`src/farmbench/tools/registry-work-order-forage.ts:109-125`), so the agent knows when a bale will actually mint.
- Price the sale from the lot's settled value (`valueCentsPerKg`) rather than a fixed catalog base so book value and cash agree (see stage 6 / S6a).

## Citations

- `lat.md/crops.md#Forage enterprise` → `src/farmbench/engine/forage.ts#advanceForageNight`, `#baleForage`, `#applyForageWorkOrderCompletion`
- `lat.md/crop-operations.md#Hauling and storage`, `#Quality grading` → `src/farmbench/engine/forage.ts#FORAGE_STORAGE`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`

# Stage 3 — Arrival discipline

**Stage verdict: Fully functional.** Buying stock creates a persisted purchase row, an early sale is refused with a specific non-destructive `STANDSTILL_BLOCK` carrying `daysRemaining`, and release is clock-derived and identical at every sale outlet. After the 6-day arrival standstill, certification is the remaining prerequisite and is issued by the movement action.

## Public tools / actions

- `buy_livestock` — `livestock.ts#livestockToolEntries` order 81.1, domain `livestock`, phase `M/A/E`, `available: state.livestock.length > 0`, `prerequisite:'livestock'`. Schema: `species` (union over `ANIMAL_IDS` minus bees), `head` integer ≥1, optional `housing`, `housingId`, `lactating`, `lactationDay`, `daysBred`. Handler: `registry-livestock.ts#buyLivestock`; purchase movement row appended at `registry-livestock-sales.ts:2253` (`kind:'purchase'`).
- `cull_livestock` — `registry/animal-care.ts#animalCareEntries` order 980; `process_livestock` order 1156; both call `livestockSaleGate` (animal-care.ts:1283).
- `manage_livestock action=sell|auction|processor_delivery` — gate via `liveHeadSaleGateBlock` / depth handlers (`registry-livestock.ts:2640`, `registry-livestock-depth.ts:285,528`).
- `sell_product` — `registry-livestock-sales.ts#sellLivestockProduct`, gated at :419 and, for scheduled head-removing pickups, at :1392.
- `send_to_processing` — `registry/markets.ts:1418`, in `LIVESTOCK_ONLY_TOOLS`; gate reached through the depth/processor path.

## Gate trace (source-verified)

- `arrivalStandstill(movements, clockOrdinal, purchaseOnFile)` (`livestock-husbandry.ts#arrivalStandstill`, :1378-1427): picks the latest purchase row (or `purchaseOnFile` when no purchase rows exist), `elapsed = clockOrdinal - purchaseOrdinal`, blocks while `elapsed < ARRIVAL_STANDSTILL_DAYS = 6` (:1363), returns `daysRemaining = 6 - max(0, elapsed)`. Starter herds with no purchase record are exempt.
- `livestockSaleGate` calls it first among structural gates (`livestock-sale-gate.ts:516-530`) and returns `STANDSTILL_BLOCK` with `daysRemaining`, `enablingTool: 'manage_livestock action:standstill_status'`. `enablingToolCoverageReport` resolves that hint against the installed provider-visible tool set (`registry.ts#enablingToolCoverageReport`, :1010-1016), so the hint names a registered tool — but the tool reports only disease status (MV-F4).
- **Outlet parity:** every gate call forwards `gate.code` and `gate.daysRemaining`:
  - `animal-care.ts:1291-1313` (cull),
  - `registry-livestock.ts:2655-2692` (`liveHeadSaleGateBlock` → `sell`, with `DEADSTOCK_REJECTION_CODE` remap),
  - `registry-livestock-depth.ts:291-319` (auction) and `:533-560` (processor delivery),
  - `registry-livestock-sales.ts:424-445` (product sale loop) and `:1398-1424` (scheduled pickup head removal),
  - `registry/markets.ts:1533` (market path).
- Purchase proof survives rollover: `appendHerdMovement` re-pins the earliest purchase row even when the 256-row window rolls (`:165-182`), so `arrivalStandstill` can still see the original purchase ordinal at sale time. Current source uses `slice(-(HERD_MOVEMENT_CAP - 1))`, which yields at most 256 rows (resolved-critical item — see findings-and-fixes.md).

## Ledger / NAV / settlement

- `buyLivestock` charges catalog price and books a 3-day feed/water reserve at nominal value (`lat.md/tool-plumbing.md#Livestock sales and processing` and `registry-livestock-sales.ts:2253+`). A refused early sale posts nothing: every caller returns `state: gate.state` (which equals the pre-call state on a structural refusal) before any removal or cash posting.
- `livestockSaleBookValueEntries` / `removeHeadAndValue` only run after `gate.allowed` (source-verified across the callers above).

## Observation / alerts

- `get_observation` publishes arrival `daysRemaining` in each herd's `standstill` and a `biosecurity:standstill:<herdId>` alert (`observe-alerts.ts:3226,4314-4317`).
- `get_livestock_movements` exposes the purchase row and premises; `get_herd_status` exposes `movements` count and `certifications` list but not the arrival clock.
- Sale refusals name `enablingTool` (except cull — MV-F6) and include `reason: 'arrival N days ago: standstill blocks the quick sale'`.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | All buy/sale tools registered once with correct phase/domain |
| Reachable | Pass | Buy requires cash/capacity; early-sale attempt needs no hidden state |
| Executed | Pass | `arrivalStandstill` runs inside the authoritative gate on every outlet |
| Effective | Pass | Early sale blocked; after 6 days gate proceeds to certificate check |
| Observable & recoverable | Pass (hint quality issue MV-F4) | `daysRemaining` in observation and rejection; recovery is waiting out the clock |
| Settled & durable | Pass | Purchase row pinned across cap rollover and year boundary by `rowOrdinal` |
| Repeatable & economical | Pass | Re-buy after sale restarts the same standstill; refusal posts no cash |

## Prior-audit cross-check (historical)

The prior `unreported-movement-farmer` audit focused on HPAI evasion (UM-1..UM-4), not on ordinary arrival discipline. No open item from that audit changes this stage's verdict; its UM-4 concern (permits ignoring bought-in quarantine) is re-derived from current source as MV-F1 in stage 4.

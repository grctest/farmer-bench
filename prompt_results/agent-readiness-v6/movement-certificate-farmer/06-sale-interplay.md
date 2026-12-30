# Stage 6 — Sale interplay

Question: do all animal and livestock-product outlets enforce the same
certificate, standstill, quarantine, withdrawal and deadstock gates, and does
each refusal name the enabling recovery tool?

## Stage verdict

**Partially functional (source-verified)** — seven outlets all funnel through one
`livestockSaleGate`, so the gate codes, enabling tools and rejection behaviour
are shared; one outlet (`sell_product`) loses the post-gate evasion fine state
(MC-3), and the movement certificate is issued while a bought-in quarantine is
active (MC-6). No runtime probe was run.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes — `cull_livestock`, `process_livestock`, `send_to_processing`, `manage_livestock` (`auction`, `processor_delivery`, `sell`), `sell_product` | `animal-care.ts:997,1173`; `markets.ts:1880`; `livestock.ts:131`; `registry-livestock-sales.ts:481` |
| Reachable | yes — all `M/A/E` and gated on a live herd (or a product lot for `sell_product`) | registry entries |
| Executed | yes — each outlet calls `livestockSaleGate` (directly or via `liveHeadSaleGateBlock` / `livestockProductGateBlock`) before any head, inventory or cash write | `livestock-sale-gate.ts:494` |
| Effective | partial — the shared gate returns one of the stable codes; the evasion fine posted on the allowed path is discarded by `livestockProductGateBlock` (MC-3) | `livestock-sale-gate.ts:76-96,350`; `registry-livestock-sales.ts:399-476` |
| Observable & recoverable | yes — each refusal returns the gate `code`, `reason`, `enablingTool` and relevant counters (`daysRemaining`, `withdrawalTicksRemaining`, `blockedIds`, `pathogen`) | `livestock-sale-gate.ts:127-148` |
| Settled & durable | yes — head removal and proceeds settle only after an allowed gate; rejected calls return `gate.state` (unchanged on rejection) | `registry-livestock.ts:2690-2762`; `registry-livestock-sales.ts:1521-1565` |
| Repeatable | yes — every outlet re-reads persisted herd/lot state on each call | `livestock-sale-gate.ts:494` |

## Outlet trace

| Outlet | Gate call | Scope | Notes |
|---|---|---|---|
| `cull_livestock` | `liveHeadSaleGateBlock(state, herd, scope.animalIds)` (`animal-care.ts:1055`) | animal ids or herd | forwards `DEADSTOCK_NOT_SALEABLE` engine code; `allowImmatureLiveSale: true` |
| `process_livestock` | `livestockSaleGate` (`animal-care.ts:1307`) | head | carries `gate.state` after allow |
| `send_to_processing` | `livestockSaleGate` (`markets.ts:2013`) | head | processor slot plan checked after the gate |
| `manage_livestock action=sell` | `liveHeadSaleGateBlock` (`registry-livestock.ts:2883`) | animal ids or head | cull quote from state; caller prices ignored |
| `manage_livestock action=auction` | `livestockSaleGate` (`registry-livestock-depth.ts:286`) | head | `allowImmatureLiveSale: true`; auction fees state-derived |
| `manage_livestock action=processor_delivery` | `livestockSaleGate` (`registry-livestock-depth.ts:529`) | head | processor capacity via slot ledger |
| `sell_product` | `livestockProductGateBlock` (`registry-livestock-sales.ts:841`, defined `:399`) | lineage herds | `sellLivestockProduct`; `schedulePickup` re-checks live head at `:1521` and carries state |

### Shared gate order and recovery tools

`livestockSaleGate` checks, in order: clinical sickness → working animal →
arrival standstill → disease quarantine → bought-in quarantine → material-vector
episode → standstill/control-zone geography → treatment withdrawal → deadstock →
certificate → broiler maturity. Each refusal sets `enablingTool` via
`livestockSaleEnablingTool` (`livestock-sale-gate.ts:127-148`):

| Code | Enabling tool |
|---|---|
| `CLINICAL_SICK` | `manage_livestock action:treat` |
| `STANDSTILL_BLOCK`, `CONTROL_ZONE_BLOCK`, `QUARANTINE_BLOCK` | `manage_livestock action:standstill_status` |
| `CERTIFICATE_REQUIRED` | `manage_livestock action:movement` |
| `DEADSTOCK_NOT_SALEABLE` | `husbandry_task action:dispose` |
| `WORKING_ANIMAL_NOT_SALEABLE` | `manage_predation action:assign_guardian` |
| `IMMATURE_BATCH` | `manage_livestock action:feed` |
| default | `manage_livestock action:inspect` |

## Defects

- **MC-3** — `livestockProductGateBlock` returns `null` when a herd passes, but
  `livestockSaleGate` may have posted the `25,000` c unreported-movement fine and
  returned it in `gate.state`. The product-sale outlet keeps the pre-gate
  `state`, so the fine is never persisted (eggs/dairy sold from an evading avian
  flock).
- **MC-6** — a quarantined herd (`quarantineUntilDay`) can still receive a
  movement certificate even though every sale outlet returns `QUARANTINE_BLOCK`.

## Notes

- Rejection paths are non-destructive: the gate returns `gate.state` (no cash,
  head, inventory or ledger change) and the outlet returns immediately.
- `sell_product` for `processed_*` / finished goods uses the separate
  `finishedGoodSaleGate` (spoilage) and does not route through the live-animal
  gate, which is correct — finished goods are not live animals.
- `manage_livestock action=sell` and `cull_livestock` waive only broiler market
  maturity; all disease, standstill, certificate and withdrawal gates still
  apply.


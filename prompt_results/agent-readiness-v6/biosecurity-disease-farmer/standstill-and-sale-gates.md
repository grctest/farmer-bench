# Stage 5 — Standstill and sale gates

Question: does every live-animal, carcass and product outlet enforce the same
standstill, quarantine, withdrawal, deadstock, certificate and control-zone
gates before removing head, inventory or cash?

## Stage verdict

**Partially functional (source-verified)** — every sale outlet routes through
`livestockSaleGate`, but one head-removal exit bypasses it (BD-1), the
non-avian standstill-radius path is skipped when distance is unknown (BD-3), and
the evasion fine is not echoed on success (BD-5). No runtime probe was run.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes — one `livestockSaleGate` exported from `livestock-sale-gate.ts:494`; 7 outlet call sites across `registry-livestock.ts`, `registry-livestock-sales.ts`, `registry-livestock-depth.ts`, `animal-care.ts`, `markets.ts` | `rg` call sites listed below |
| Reachable | yes — every producer handler invokes the gate before any mutation | call sites below |
| Executed | yes — `liveHeadSaleGateBlock` and direct `livestockSaleGate` calls share the same ordering | `livestock-sale-gate.ts:528-812` |
| Effective | yes — codes `CLINICAL_SICK`, `WORKING_ANIMAL_NOT_SALEABLE`, `STANDSTILL_BLOCK`, `QUARANTINE_BLOCK`, `CONTROL_ZONE_BLOCK`, `WITHDRAWAL_*`, `DEADSTOCK_NOT_SALEABLE`, `CERTIFICATE_REQUIRED`, `IMMATURE_BATCH` | `LIVESTOCK_SALE_GATE_CODES` `:76-92` |
| Observable & recoverable | partial — `livestockSaleEnablingTool` maps each code to the clearing tool (`:127-150`); the evasion fine is not disclosed on success (BD-5) | `livestock-sale-gate.ts:127` |
| Settled & durable | yes — the gate returns a new state with any evasion fine posted; each caller propagates it (`state = gate.state` / `gate.state.ledger`) | `animal-care.ts:1341`; `registry-livestock-sales.ts:1563`; `markets.ts:2366` |
| Repeatable | yes — codes are deterministic from persisted state | — |

## Gate order (authoritative)

`livestockSaleGate` (`livestock-sale-gate.ts:494-826`):

1. `isClinicallySick(herd)` — persisted flag only (`:528`)
2. `workingAnimalNotSaleable(speciesId)` — species with no cull product (`:537`)
3. `arrivalStandstill` — 6-day purchase standstill (`:553`)
4. `herdQuarantined(herd)` (disease) and `herd.quarantineUntilDay` (`:568-585`)
5. active farm-level material-vector episode and pending marker (`:589-624`)
6. HPAI control zone / ASF-PRRS standstill radius, including the farm-level zone that outlives its herd (`:625-714`)
7. `saleGateForHerd(herd, treatments, currentTick, animalIds)` — withdrawal (`:719`)
8. dead individual rows (`:744`)
9. `certificateForHerd(herd, ordinal)` (`:758`)
10. broiler maturity (unless `allowImmatureLiveSale`) (`:775`)
11. `postEvasionFine(state, evasion)` — only on the allowed path (`:812`)

## Outlet parity matrix

| Outlet | Handler | Gate call | Gate state kept on success | Evasion fine echoed on success |
|---|---|---|---|---|
| `manage_livestock action=sell` (live head) | `sellLivestock` `registry-livestock.ts:2770` | `liveHeadSaleGateBlock` `:2883` → `livestockSaleGate` `:2698` | yes (`state = gateResult.state`) | no (BD-5) |
| `cull_livestock` | `animal-care.ts:997` | `liveHeadSaleGateBlock` `:1055` | yes (`state = gateResult.state`) | no (BD-5) |
| `process_livestock` | `animal-care.ts:1173` | `livestockSaleGate` `:1307` | yes (`state = gate.state` `:1341`) | no (BD-5) |
| `manage_livestock action=auction` | `manageLivestockDepth` `registry-livestock-depth.ts` | `livestockSaleGate` `:286` (allowImmatureLiveSale) | yes (`gate.state.ledger`) | no (BD-5) |
| `manage_livestock action=processor_delivery` | `manageLivestockDepth` | `livestockSaleGate` `:529` | yes | no (BD-5) |
| `send_to_processing` | `markets.ts:1878` | `livestockSaleGate` `:2013` | yes (`settledState = certificationOutcome.state`, based on `gate.state`) | **yes** (`markets.ts:2518`) |
| `sell_product` (livestock product) | `sellLivestockProduct` `registry-livestock-sales.ts` | `livestockProductGateBlock` `:399` → `livestockSaleGate` `:424` (lineage-scoped herds) | yes | no (BD-5) |
| product scheduled pickup | `registry-livestock-sales.ts:1521` | `livestockSaleGate` | yes (`state = gate.state` `:1563`) | blocked branch only |
| **`rehome_livestock`** | `animal-care.ts:1782` | **none** | n/a — **bypasses every gate (BD-1)** | n/a |

## Outlet-specific behaviour

- **Live-head sale** (`sellLivestock`): also checks `lotFoodSafetyBlock` and the
  apiary trade hold via `liveHeadSaleGateBlock` (`registry-livestock.ts:2713`);
  `cullQuoteForHerd`, welfare and transport multipliers price settlement; a
  transport mortality head loss is recorded on the movement.
- **Carcass outlets** (`process_livestock`, `send_to_processing`,
  `processor_delivery`): carcass grade, welfare floor (`WELFARE_MINIMUM_STANDARD
  = 50`), transport welfare, processor capacity slots and the late-sale haircut
  are applied after the gate; caller grade/weight/price keys are ignored.
- **Product sale** (`sell_product`): `livestockProductGateBlock` resolves the
  lot lineage to source herds; when lineage is absent it falls back to every
  herd of the species. Honey is exempted from the herd gate and uses the apiary
  hold.
- **Bypass** (`rehome_livestock`): removes head with no gate, records a
  `transfer` movement and pays a fee — see BD-1.

## Specific gate checks verified in source

- **Withdrawal** is the longest outstanding course
  (`withdrawalTicksRemaining = max(0, start + withdrawal - currentTick)`,
  `livestock-health.ts:185`), scoped by `animalIds` in `saleGateForHerd`
  (`livestock-cohorts.ts:1743`), which returns `WITHDRAWAL_ACTIVE` when all
  active head are blocked and `COHORT_MIXED_WITHDRAWAL` otherwise.
- **Deadstock** is read from `herd.individuals[].status/healthStatus`; the
  `husbandry_task action=dispose` path retires the dead rows
  (`animal-care.ts:780-788`).
- **Certificate** is state-derived; a caller `certificateId` is echoed in
  `ignoredArgs` (`registry-livestock-followups.ts:156`).
- **Clinical sick** is a persisted flag; no caller health/grade label can set
  or clear it.
- **Rollback**: every `!gate.allowed` return happens before cash, inventory or
  head is written. The one mutation the gate itself can make (the evasion fine)
  only happens on the allowed path, and callers carry `gate.state` forward.


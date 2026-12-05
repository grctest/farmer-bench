# Stage 2 — Registration and loads

Seed/rulesetId/opening scenario: not re-probed. Horizon: 365 days. Evidence: source-verified.

## Evidence matrix

| Action | Schema / registration | Handler | Mutation | Cash/ledger | Persisted state | Observation | File:symbol | Class | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| `manage_sprayer action=register` | domain field_work M/A/E; machineId/machine_id | `registerSprayer`: non-empty id, machine must exist in fleet and be delivered (`machineDelivered`), duplicate ⇒ `ALREADY_CONTAINED`, cap 12 ⇒ `RECORD_CAP_EXCEEDED` | appends machine record (no residue) | none (free) | hygiene seam created | NOT_FOUND path carries enablingTool `manage_sprayer register`; duplicate returns ALREADY_CONTAINED code | `engine/sprayer-hygiene.ts#registerSprayer` | source-verified | Partially — opt-in seam (see below); odd duplicate code |
| `manage_sprayer action=inventory` | productId/product_id, quantityL, shelfLifeDays (default 365) | `inventoryPesticide`: seam must exist, productMode must be known, quantityL>0 finite, cap 24 records; price = catalog base_price.amount_cents per L if product found else fallback 1,200c/L; cash gate full price | appends storage record; **does not create/move inventory lots** | full catalog price debited crop_protection/cash at recording (double-purchase — L36-H2) | storage record (expiry same-year clamped) | costCents echoed | `sprayer-hygiene.ts#inventoryPesticide/#PESTICIDE_STORAGE_CENTS_PER_L`; catalog `products/crop_protection.json` (1850–4800c/L) | source-verified | **Fail (linkage)** — L36-H2 |

## Trace

Registration is explicitly **opt-in** (engine header: "With no registered sprayer the changeover gate is a no-op and existing spray behavior is bit-identical"; booking comment: "unregistered machines skip the check"). Consequences documented for the persona: (1) hygiene never activates unless the agent registers; (2) even then, spray booking checks only a caller-named machine (Stage 3, L36-M1); (3) storage records are purely advisory — spray completion consumes `state.inventory` lots (order_input purchases), never hygiene storage records (Stage 6), and `storageEfficacyFactor` returns 1.0 when no records exist, so skipping inventory is free and strictly better than recording (records can only drag the factor ≤1 once expired, floored at 0.5).

Caller-created storage cannot bypass purchase truth in the other direction either: `inventory` *charges* the full per-litre catalog price (1850–4800c/L for the five crop-protection SKUs) via `pay()` — but that payment buys no sprayable inventory lot, it buys an advisory record. The same chemical must still be bought via `order_input` into inventory lots to spray. Double payment for one physical stock (L36-H2).

Expiry arithmetic: `expiryYearIndex` is always the current year and `expiryDay = min(365, day + shelfLifeDays)` — a 365-day shelf bought on day 200 expires day 365 of the same year, and next year the record is instantly ~a year past its clamped expiry (factor decays toward the 0.5 floor by formula `1 − overdueDays/180`, never zero — aged stock stays half-effective forever). Quantity/expiry arithmetic does not survive year rollover correctly (Stage 5).

Duplicate/cap handling: machine cap 12 hard-stops registration (no eviction); storage cap 24 lifetime (L36-M2). Modes: `PRODUCT_MODE` covers exactly the five catalog crop-protection SKUs (two fungicides share `fungicide` mode — changeover between fungicide-generic and fungicide-blight is treated as same-mode compatible).

## Gate verdict: Partially functional (registration), Fail (storage linkage within this stage)

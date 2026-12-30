# 3. Application mechanics

## Scope

Verify `applySoilAmendment` gives uptake 1.12 (120 d) and 1.05 (60 d)
respectively; the application must change real field state with the published
rate and units, not just a notice.

## Reality

`apply_soil_amendment` (`src/farmbench/tools/registry/soil-amendments.ts:46`)
validates `amendmentId` with `isAmendmentId`, then calls `applySoilAmendment`
(`src/farmbench/engine/soil-amendments.ts:222`) with the field id and
`state.clock`.

`applySoilAmendment`:

1. Resolves the field (`UNKNOWN_FIELD`), checks the stage window via
   `amendmentApplicationInWindow` (`soil-amendments.ts:108`), resolves the
   catalog price (`UNKNOWN_PRODUCT`), and enforces the 6-record cap
   (`MAX_AMENDMENTS_PER_FIELD`, `RECORD_CAP_EXCEEDED`).
2. Is idempotent for the same `(amendmentId, yearIndex, day)` — returns
   `{ok: true, costCents: 0}` with unchanged state.
3. Charges `field.acres * catalogPriceCentsPerAcre`, plus a 900¢/acre waste
   penalty when two same-id records are already active
   (`MAX_ACTIVE_AMENDMENTS_PER_ID = 2`,
   `AMENDMENT_OVER_APPLICATION_PENALTY_CENTS_PER_ACRE = 900`).
4. If the farm holds enough `acre`-unit inventory for that amendment, consumes
   `field.acres` units and credits `inventory` instead of `cash`; otherwise
   debits `fertilizer` against `cash`.
5. Persists a dated record on `field.amendments` with `durationDays: 120` (or
   `60`), `untilDay = min(730, day + persistenceDays)`, and
   `untilYearIndex = floor((startOrdinal + durationDays - 1) / 365)`.
6. Returns the updated state (fields, ledger, inventory, finance.cashCents).

`amendmentUptakeFactor` (`soil-amendments.ts:479`) multiplies the active
profile `uptakeFactor` (1.12 for mycorrhizal, 1.05 for seed treatment), clamps
at `MAX_AMENDMENT_UPTAKE_FACTOR = 1.2`, and returns 1 when no record is active.

## End-to-end trace (stage 3)

| Gate | Evidence |
|---|---|
| Exposed | Exactly one `apply_soil_amendment` entry; phase `M/A/E`; handler reads `fieldId`/`amendmentId`; schema closed. |
| Reachable | No prerequisite, no capacity gate; an agent with cash or enough inventory can apply. |
| Executed | Handler → `applySoilAmendment`; synchronous persisted mutation of `field.amendments`, `ledger`, `finance.cashCents`, `inventory`. |
| Effective | `amendmentUptakeFactor` is consumed per tick in `createAgronomySystem` (`src/farmbench/engine/agronomy.ts:1879`) and in `amendmentWaterFactor` (`agronomy.ts:2048`). |
| Observable | `get_amendment_status` (fields: `records`, `uptakeFactor`, `waterFactor`, `nitrogenCreditKgHa`); observation `amendmentProfile` (stage 6). |
| Settled | Ledger debit `fertilizer`, credit `cash` or `inventory`; cash recomputed via `accountBalanceCents`. |
| Repeatable | Same-day duplicate is idempotent; later days create new records up to cap 6; effect re-reads active records each tick. |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Mycorrhizal profile is 1.12 × 120 d | `source-verified` | `soil-amendments.ts#AMENDMENT_PROFILES` |
| Seed treatment profile is 1.05 × 60 d | `source-verified` | `soil-amendments.ts#AMENDMENT_PROFILES` |
| Application mutates persisted field state | `source-verified` | `soil-amendments.ts#applySoilAmendment` |
| Uptake clamps to 1.2 | `source-verified` | `soil-amendments.ts#amendmentUptakeFactor` |
| Consumption is unit-gated to `acre` | `source-verified` | `soil-amendments.ts#consumeAmendmentInventory` |

## Findings

- **BIO-9 (Low):** the exported provider schema for `apply_soil_amendment`
  advertises ~30 unrelated properties (`animal_id`, `colony_id`, `contract_id`,
  `crop_id`, `herd_id`, `loan_id`, `lot_id`, `machine_id`, `order_id`,
  `policy_id`, `premises_id`, `program_id`, `supplier_id`, `work_order_id`,
  `worker_id`, `year_index`, `zone_id`, …) plus `inventoryLotId`, which the
  handler never forwards to `applySoilAmendment`. `get_amendment_status` also
  advertises `days`/`mode`/`fromDay`/`toDay`/`yearIndex`/`zone_id`. Generated
  from `fallbackArgKeysFor` at `src/farmbench/tools/registry.ts:449`; a caller
  passing `inventoryLotId` gets no error and no lot selection.
- **BIO-12 (Medium):** if the farm holds a partial inventory lot (fewer
  acre-units than `field.acres`), `consumeAmendmentInventory` returns `null`,
  `consumed` becomes `null`, and the full cost is charged to cash while the
  partial lot stays in inventory. No signal is returned to the agent, so it can
  double-buy and pay cash for units it already holds.
- **BIO-14 (Low):** see stage 1 (static catalog import).

## Verdict (stage 3)

**Partially functional** (source-verified). Core application mechanics work;
partial-inventory handling and schema honesty are defects.

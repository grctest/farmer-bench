# Findings and fixes — aquaculture fish pond farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### F14-04 — Medium — `sell_fish` reads `lotId` but uses it only for `lienSaleGuard` (`crop-animal-expansion

**Finding (source-verified).** `sell_fish` reads `lotId` but uses it only for `lienSaleGuard` (`crop-animal-expansion.ts:607-611`); it calls `sellFish(state, quantityLb, clock)` (619-623), which filters fish lots and consumes them in inventory order (`animal-enterprises.ts:984-1046`). A caller naming a low/high-value lot can be filled from a different lot, so grade/value proration does not follow the requested id.

**Fix.** Thread requested `lotId` into `sellFish` as optional arg; when present select only that lot, reject `NO_SUCH_LOT`/`INSUFFICIENT_INVENTORY` when absent/short, and apply lien guard to the same id.

**Positive regression scenario (proposed).** Sell from a specified grade-A fish lot; assert exactly that lot's quantity/value are consumed and cash matches its prorated price.

**Negative regression scenario (proposed).** Request nonexistent or pledged `lotId`; assert `NO_SUCH_LOT` or `SALE_REQUIRES_LIEN_RELEASE` with unchanged inventory and ledger.

### F14-07 — Low — Harvest maturity gate is `status

**Finding (source-verified).** Harvest maturity gate is `status.growthDays <= 0` (`animal-enterprises.ts:815`), not the published 120-day `FISH_GROWTH_DAYS` (line 48). After one growth day a pond yields a saleable lot with immature grade downgrade (B/C at 826-835) instead of a `NOT_READY` rejection.

**Fix.** Enforce `growthDays >= FISH_GROWTH_DAYS` for the advertised maturity gate, or document early harvest as a deliberate grade-discounted option in the tool description and observation (engine already applies B/C downgrade).

**Positive regression scenario (proposed).** Harvest at exactly 120 growth days; assert grade A and full 1.5 lb/fingerling quantity.

**Negative regression scenario (proposed).** Harvest after one growth day; assert either `NOT_READY` or a disclosed immature grade with reduced quantity/value.

## Resolved since the prior audit

- **F14-01 resolved** — `animal-enterprises.ts#buildFishPond` checks `FIELD_NOT_OWNED` with `enablingTool:'buy_land'`.

- **F14-02/F14-03 resolved** — `harvestFishPond` uses `WORK_ORDER_REQUIRED`/`WORK_ORDER_NOT_ACTIVE`, auto-booked `QUEUED` order and `activate_work_order`.

- **F14-05 resolved** — `fishProvisionalPrice` resolves `fish-cents-per-lb` from the catalog with `source:'catalog'`.

- **F14-06 resolved** — `advance_aquaculture_night` is a `previewOnly:true` read; the canonical tick owns growth.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/animal-enterprises.ts#sellFish`, `src/farmbench/engine/animal-enterprises.ts#fishPondStatus`, `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`. Changed files: `src/farmbench/engine/animal-enterprises.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.

# Stage 3: Application mechanics

Entity `biochar`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | One `apply_soil_amendment` entry, order 24.95, phase `M/A/E` (`src/farmbench/tools/registry/soil-amendments.ts:43-81`). | source-verified |
| Reachable | Known amendment id, catalog-priced row, field exists, record cap not hit, cash covers the charge (`src/farmbench/engine/soil-amendments.ts:232-300`). | source-verified |
| Executed | `applySoilAmendment` appends the record and posts the ledger entry synchronously (`:308-375`). | source-verified |
| Effect: uptake | `uptakeFactor 1.07` multiplies the crop quality chain in agronomy (`src/farmbench/engine/agronomy.ts:1795`), capped by `MAX_AMENDMENT_UPTAKE_FACTOR` 1.2 (`src/farmbench/engine/soil-amendments.ts:74, 478-491`). | source-verified |
| Effect: water | `waterHoldingUplift 0.12` raises the water channel multiplier (`src/farmbench/engine/agronomy.ts:1969`; `src/farmbench/engine/soil-amendments.ts:494-505`, uplift capped at 0.3). | source-verified |
| Effect: N | Profile N credit is 0 (`:44`), so no N path applies. | source-verified |
| Persistence | `durationDays` 730 is the authority; `isActiveAmendment` compares absolute ordinals, so a day-300 application stays active into year 2 (`:179-209`). The persisted `untilDay` is capped at 730 by the invariant while `untilYearIndex` carries the real end (`:304-317`; `src/farmbench/engine/state/invariants-extra.ts:497-511`). | source-verified |
| Persisted | `field.amendments` record. | source-verified |

## Trace

- Public tool: `apply_soil_amendment` (`src/farmbench/tools/registry/soil-amendments.ts:46`).
- Handler: entry `invoke` → `applySoilAmendment` (`src/farmbench/engine/soil-amendments.ts:221`).
- Engine mutation: `field.amendments` append; `fertilizer`/`cash` or `fertilizer`/`inventory` posting (`:318-353`).
- Scheduler/Night caller: agronomy per-tick pass (`src/farmbench/engine/agronomy.ts:1795, 1969`).
- Persisted state/invariants: cap and `untilDay` bounds (`src/farmbench/engine/state/invariants-extra.ts:497-511`).
- Observation/alert: `get_amendment_status` (`src/farmbench/tools/registry/soil-amendments.ts:92-114`); `amendmentAlerts` (`src/farmbench/engine/soil-amendments.ts:387-430`).
- Ledger/NAV: expense once; inventory credit when a matching lot is consumed.

## Findings

- **B-1 (High):** the out-of-window refusal returns an unregistered code. At flowering/grain_fill/mature, `applySoilAmendment` returns `{ ok: false, code: 'OUT_OF_WINDOW' }` (`src/farmbench/engine/soil-amendments.ts:102-111, 235-237`), but `OUT_OF_WINDOW` is absent from the result-code union (`src/farmbench/tools/tool-codes.ts`), so the dispatcher returns `HARNESS_ERROR` and records it in `session.harnessErrors` (`src/farmbench/runner/dispatcher.ts:1495-1512`).
- **B-6 (Low):** partial inventory is ignored. `consumeAmendmentInventory` returns `null` unless the full field acreage is covered (`src/farmbench/engine/soil-amendments.ts:113-155`), and the handler then charges full cash and leaves the lots untouched (`:279-300`).
- **B-7 (Low):** no acre or zone scoping; the charge and record always cover `field.acres` (`:277, 282`).

## Stage verdict

**Partial.** Uptake and water effects genuinely reach persisted crop state with a durable 730-day window, but the window rejection is a harness fault and inventory handling has gaps.

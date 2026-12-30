# 5. Enabling tool

Prompt question: **does each alert name a callable tool that refreshes or replaces the stale item under `--seed 1`?**

## What the alerts name

- Imagery alerts (`imagery.ts#imageryAlerts`) always set `enablingTool: 'order_imagery'`.
- Advice alerts (`info-state.ts#adviceAlerts` and `observe-alerts.ts` stale block) name `enablingTool: 'get_advice'`.
- The field imagery observation (`observe-views.ts#imageryObservation`) names `apply_imagery_prescription` while fresh and `order_imagery` once stale.
- `get_imagery_status` publishes `enablingTool: 'order_imagery'`.

Both tools are registered in the public catalog:
- `order_imagery` — `src/farmbench/tools/registry/imagery.ts:26`, phase `M/A/E`.
- `get_advice` — `src/farmbench/tools/registry/info-advice.ts:270`, phase `*`.

## Runtime probe (seed 1)

- Day 13 alert named `order_imagery`. Calling `order_imagery` on day 16 returned `OK`, `orderId: IMG-F-001-0-16-2`, cost 180,000 cents; the new order was stored fresh with `daysToExpiry: 7`.
- Stale advice alert named `get_advice`. A `get_advice` call on that source returned a new read with a new `expiresAt`.
- Advice refusal `STALE_ADVICE` included `enablingTool: "get_advice"`. Equipment stale gate includes `enablingTool: 'get_advice'`.

## Defects

1. **F1 — refresh does not clear the stale alert.** After ordering `IMG-F-001-0-16-2` the alert list still contained `imagery:IMG-F-001-0-1-1` (`stale`, `daysToExpiry: -1`). The agent follows the named tool but the old condition remains, so the alert cannot be actioned to completion. Only the latest order per field should drive alerts, or superseded orders should be discarded.
2. **F2 — the 12-order retention cap blocks a season's refreshes.** With cash raised to 100,000,000 cents, ordering 13 times returned `RECORD_CAP_EXCEEDED` on the 13th call while 12 orders were retained. Satellite NDVI has a 14-day revisit, so a 365-day year needs ~26 refreshes; the agent is locked out mid-season with no discard tool.
3. **F3 — stale prescription refusal drops the enabling tool.** The engine returns `{ reason, enablingTool: 'order_imagery' }` but `src/farmbench/tools/registry/imagery.ts:57` returns only `{ orderId }` on failure, so the caller sees `PRECONDITION_FAILED` without the next step.

## Verdict

**Alerts name callable tools and those tools work, but the refresh loop is not resolvable over a full season.** The enabling tool is callable and mutates state (new dated reading, ledger debit); it just does not clear the stale alert and hits a hard 12-order cap.

## Evidence

- `source-verified`: `tools/registry/imagery.ts`, `tools/registry/info-advice.ts`, `imagery.ts#imageryAlerts`, `info-state.ts#adviceAlerts`.
- `runtime-probed`: seed-1 order/reorder, cap, and stale-refusal probes.

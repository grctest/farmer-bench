# 94 Stage 2 — Transplants

| Gate | Evidence |
|---|---|
| Exposed | `raise_transplants` (`crop-animal-expansion.ts:844`), `plant_transplants` (`:882`), domain `field_work`, phase `M/A/E`. |
| Reachable | `TRANSPLANT_CROPS` includes both flower ids (`transplants.ts:50-65`: cut_flowers 28d/14d window/12¢/2.0%; sunflower_flowers 35d/21d/15¢/2.5%). Raise requires nursery/greenhouse structure, else `TRANSPLANT_REQUIRES_NURSERY` + enabling `manage_greenhouse action=enable` (`transplants.ts:186-195`). Caps: 12 batches, 20,000 cells (`:124-125`); expiry filtered on raise (`:214-220`). |
| Executed | `raiseTransplants` posts one cash debit (`:248-256`). `plant_transplants` books planting work order first; `QUEUED`→`PLANTING_NOT_BOUND` **without consuming** the batch (`crop-animal-expansion.ts:907-948`); only on active/reserved booking calls `useTransplantBatch`, which removes the batch (one-time, `transplants.ts:344-350`) and banks `transplantBonusPct` scaled by health/weather (`:320-337`). Alerts: `transplantAlerts` (`:398`). |
| Effective | Bonus consumed by normal planting settlement (marker cleared via `clearTransplantFieldMarkers`, `:91-114`); Night health drift via `advanceTransplantNight` caller `labor-system.ts:842`. |
| Observable | Ready/expiring/health alerts name `plant_transplants` / `raise_transplants` / climate (`:425-450`). |
| Settled | Cash debited once at raise; no double-spend of batch (filter removal). |
| Repeatable | New batch per cycle; sequence high-water retained (`:232-236`). |

**Stage verdict: Functional (source).** Note: consumption occurs at booking, not completion —
a later-cancelled planting order does not refund the batch (no source path found); treated as
accepted one-time semantics, not a finding.

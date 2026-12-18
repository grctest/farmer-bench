# Verification - parts-on-paper repair farmer

## Read

- All non-test `lat.md/*.md` docs and root `README.md`.
- `src/farmbench/engine/shop.ts`, `machinery.ts` (valuation/repair),
  `upkeep.ts`, `finance-upkeep.ts`, `scoring.ts` (inventory/NAV buckets),
  `tools/registry/shop.ts`, `tools/registry/finance.ts` (upkeep handlers).

## Runtime probe (bounded, play CLI)

Environment: Bun 1.4.5, `/workspace/farmer-bench`.

```sh
bun src/farmbench/cli.ts play --seed 1 --commands '[
 "call {\"name\":\"manage_shop\",\"args\":{\"action\":\"order\",\"partId\":\"oil_filter\",\"quantity\":1}}",
 "call {\"name\":\"manage_shop\",\"args\":{\"action\":\"open\",\"machineId\":\"row_crop_tractor_150\",\"partId\":\"oil_filter\"}}",
 "call {\"name\":\"manage_shop\",\"args\":{\"action\":\"status\"}}",
 "call {\"name\":\"advance_one_day\",\"args\":{}}",
 "call {\"name\":\"advance_one_day\",\"args\":{}}",
 "call {\"name\":\"manage_shop\",\"args\":{\"action\":\"open\",\"machineId\":\"row_crop_tractor_150\",\"partId\":\"oil_filter\"}}",
 "call {\"name\":\"manage_shop\",\"args\":{\"action\":\"order\",\"partId\":\"oil_filter\",\"quantity\":3}}",
 "call {\"name\":\"manage_shop\",\"args\":{\"action\":\"status\"}}",
 "call {\"name\":\"manage_shop\",\"args\":{\"action\":\"open\",\"machineId\":\"combine_class7\",\"partId\":\"oil_filter\"}}",
 "quit"]'
```

Observed: day-1 open refused `INSUFFICIENT_INVENTORY`; day-3 open OK; after
ordering 3 more the status line read `{partId:'oil_filter', quantity:3,
arrivesDay:3, arrivesYearIndex:0}` and the next open returned OK
(`JOB-0-3-1`).

## Not probed

- A full repair completion after the ready date (needs further day advances; the
  completion path is source-verified).
- The upkeep haircut and due-window wiring (absence proven by grep, not runtime).
- No test suite was run, per the brief.

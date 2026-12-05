# Welfare-premium farmer — audit (prompt 50)

Scope: narrow welfare-certified seller strategy over 365 days through public tools only. Manual read/grep/`lat_locate` only; **no bash/tests/lint/`lat check`/providers; runtime NOT re-probed.** Claims labelled source-verified / committed-artifact / historical. WP-01/WP-03 prompt notes re-derived, not trusted.

Context recorded, not executed: illustrative seed `--seed 1`, single ruleset (`README.md:13` committed-artifact), horizon 365 days.

## Verdict

| Axis | Result |
|---|---|
| Overall | **Partially functional** (source-verified) |
| Technical | **Partially supported** — welfare index, care ledger, housing, husbandry and product/processor premium are live; live-sell/auction premium and transport parity are not |
| Economic | **Not demonstrated / not verifiable here** — no run executed; generic reference (crop/layer scripted driver, `README.md:3`) does not prove this persona |

## Index

1. [01-orientation.md](01-orientation.md) — `get_welfare_report`, `get_herd_status`, `inspect`
2. [02-care-ledgers.md](02-care-ledgers.md) — `husbandry_task`, `manage_workforce roster/run_round/gaps`, cold chain
3. [03-housing-and-stocking.md](03-housing-and-stocking.md) — `get_herd_guide`, housing/pasture tools, stocking pressure
4. [04-husbandry.md](04-husbandry.md) — breed/assist/parturition, procedures, shearing
5. [05-transport.md](05-transport.md) — sell vs auction vs processor_delivery vs cull vs send_to_processing transport
6. [06-premium-settlement.md](06-premium-settlement.md) — `sell_product`, lot creation, cull, live sell, auction, processor, `livestockSaleGate`
7. [07-profit.md](07-profit.md) — costs vs premium, repeat cycle, NAV

Plus [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Headline (source-verified)
Live: single welfare authority `herdWelfare/farmWelfare/welfarePremiumMultiplier` (`engine/livestock-welfare.ts:77,96,243`), floor 50 (`livestock-constants.ts:7`, re-exported `:24`; processor floor is now an alias `DELIVERY_WELFARE_FLOOR = WELFARE_MINIMUM_STANDARD`, `livestock-processing.ts:481` — prompt WP-03 duplicate is gone in current source). Care feed is inventory-backed with tick claim + ledger (`animal-care.ts:490-540` — WP-01 resolved).
Top defects: welfare premium multiplier is **not applied** on live `sell` or `auction` (only procedure×transport / transport); `processor_delivery` applies **no transport welfare at all** while `send_to_processing` hardcodes standard/4h and ignores caller; `farmMeetsWelfareStandard` is reported, not gating, outside certification.

# 95 Stage 1 — Orientation

| Gate | Evidence |
|---|---|
| Exposed | `get_fields` (`observe.ts:372`), `get_field_status` (`observability.ts:458`), `get_variety_ranking` (`observe.ts:1584`), `get_market_offers` (`observe.ts:1656`), `get_observation` (`observe.ts:314`). |
| Reachable | Variety rows exist for both flower crops: `cut_flowers_mixed_early/full`, `sunflower_flowers_ornamental_early/tall` (`varieties.json:95-127`, MX-04 confirmed) served by `varietiesForCrop` (`varieties.ts:190`) / `rankVarieties` (`:198`). Oilseed `sunflower` rows separate. |
| Effective | Agent can distinguish blocks by cropId (`cut_flowers`/`sunflower_flowers` vs `sunflower`); price sets differ by catalog unit (`sunflower.json` 25¢/lb vs flowers 650/900¢/bunch). |
| Observable | Observation layer surfaces stands, lots, market standing. |

**Stage verdict: Functional (source).** Naming friction (not ranked): `sunflower` vs
`sunflower_flowers` differ by suffix only; every read must show cropId, not display name.

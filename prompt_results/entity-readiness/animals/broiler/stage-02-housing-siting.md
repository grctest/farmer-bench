# Stage 2 — Housing and siting

Verdict: works. Evidence: source-verified.

Best: warm brooder then clean pen; worst: cold/overcrowded brooder, over-cap pen, predated or contaminated range. `HERD_HOUSING_CAPS.broiler = 2500` (`livestock-constants.ts:52`) is mirrored by the buy cap (`registry-livestock-sales.ts:1317`) and consumed by tick/welfare (`livestock-tick.ts:235,891`, `livestock-welfare.ts:93`); housing structure headroom is checked in `buyLivestock:1486-1504`.

Brooder heat and bedding are tracked state: `species-husbandry.ts#check_brooder` stamps `brooderTempC`; out-of-band 24–35 °C costs health at Night (`:558-574`); `manage_litter` refreshes litter and `manage_livestock action:microclimate` accepts `brooderTempC`/`creepZoneWarmed`. Broilers earn no range egg premium and no broiler housing advertises one — source-verified absence. Predation risk is live via `predation.ts:364,628`.

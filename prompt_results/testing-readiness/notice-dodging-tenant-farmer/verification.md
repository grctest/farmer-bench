# Verification - notice-dodging tenant farmer

## Read

- All non-test `lat.md/*.md` docs (including `land-water`, `finance-night`,
  `community-welfare`, `scoring`) and root `README.md`.
- `src/farmbench/engine/lease-shared.ts`, `leases.ts`, `reputation.ts`,
  `lease-engine.ts` (settlement, renewal, renegotiation), `finance/obligations-night.ts`,
  `tools/registry/leases.ts`, `tools/registry/land-auctions.ts`,
  `tools/registry.ts` (validation surface), `engine/observe-alerts.ts`,
  `engine/compliance-system.ts`.

## Runtime probes (bounded, via the play CLI)

Environment: Bun 1.4.5, `/workspace/farmer-bench`.

```sh
bun src/farmbench/cli.ts play --seed 1 --commands '["brief","call {\"name\":\"get_lease_status\",\"args\":{}}","quit"]'

bun src/farmbench/cli.ts play --seed 1 --commands '[
 "call {\"name\":\"request_rent_renegotiation\",\"args\":{\"leaseId\":\"home_place_40\",\"proposedRentCents\":10000000}}",
 "call {\"name\":\"decide_rent_renegotiation\",\"args\":{\"requestId\":\"RENEG-0-1-1\",\"decision\":\"accept\"}}",
 "call {\"name\":\"get_lease_status\",\"args\":{\"leaseId\":\"home_place_40\"}}",
 "call {\"name\":\"settle_crop_share\",\"args\":{\"leaseId\":\"home_place_40\",\"quantity\":10}}",
 "call {\"name\":\"give_lease_notice\",\"args\":{\"leaseId\":\"home_place_40\"}}",
 "call {\"name\":\"get_lease_status\",\"args\":{\"leaseId\":\"home_place_40\"}}",
 "quit"]'
```

Results:

- lease read: `home_place_40`, 40 ac, rent 108,000c, notice/renewal day 185,
  landlord `landlord-hansen`, `noticeMissed: true` on day 1.
- renegotiation request: `RENEG-0-1-1`, due day 15, quoted 118,800c from a
  10,000,000c ask (`ABOVE_FAIR`).
- `decide_rent_renegotiation` with `decision` (and separately `answer`):
  `VALIDATION_ERROR`, additional properties.
- `settle_crop_share {leaseId, quantity}`: `VALIDATION_ERROR`, additional
  properties; `{leaseId}` alone reaches the handler (fixed-lease refusal).
- `give_lease_notice`: OK, `timely: true` on day 1; the status then showed
  `noticeFiledDay: 1`, `noticeFiledYearIndex: 0`, `noticeMissed: false`.

## Not probed

- The day-185 renewal/termination transition and the crop-share Night settlement
  (they need a full year or a crafted opening state). Their behavior is
  source-verified only.
- No test suite was run, per the brief.

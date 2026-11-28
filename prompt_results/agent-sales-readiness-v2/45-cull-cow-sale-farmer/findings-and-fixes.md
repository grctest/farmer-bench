# Findings and fixes — cull-cow-sale farmer

**Evidence legend.** `[SV]` source-verified (file/symbol + live-caller chain). `[RP]` runtime-probed fixed-seed dispatcher (`seed:'1'`). `[CA]` committed reference artifact. No live model provider was invoked.

## F-01 — HIGH (open): two cull outlets price and reward differently
`[SV][RP]` `sellLivestock` (`tools/livestock/registry-livestock.ts:2151-2426`) applies the class curve, commission, buyer standing, welfare payout and `recordSaleReputation`; `cull_livestock` (`tools/registry/animal-care.ts:855-1007`) uses flat `defaultCullPriceCentsPerHead` at `:929`, fixed standard transport and no reputation. Seed-1 probe: 5 head → 335c net vs 582c payout. Both share the gate but not the quote.
**Fix:** have `cull_livestock` call `cullQuoteForHerd` and the shared settlement/reputation helpers, or remove it and point all observation hints at `manage_livestock action:sell`.

## F-02 — HIGH (open): transport mortality is reported, not settled
`[SV][RP]` `transportWelfare` can produce `mortalityHead` (`engine/livestock-welfare.ts:340-361`), but both sale handlers only echo it (`registry-livestock.ts:2421`, `animal-care.ts:1002`). Seed-1 probe: reported mortality 1, herd 60→55 after selling 5 (expected 54).
**Fix:** deduct mortality in the same herd write, append a death movement and route to the disposal task; report `netHeadRemoved`.

## F-03 — MEDIUM (open): standstill/withdrawal result not pre-observable
`[SV]` `observe-views.ts:871-881` omits `gateCode`/`daysRemaining` even though `livestockSaleGate` returns them (`engine/livestock-sale-gate.ts:304-397`); seed-1 `sales` also has no cull slice because the only herd is prime `[RP]`.
**Fix:** publish gate fields and prime-cull quotes in the cull slice.

## Now fixed (not counted as open)
- Observation quote divergence: `observe-views.ts:857-880` now uses the engine curve and `enablingTool:'manage_livestock action:sell'`; stale v2 claim of `send_to_processing` is resolved.
- Gate authority: both outlets now call `liveHeadSaleGateBlock` (`registry-livestock.ts:2252`, `animal-care.ts:899`) before any cash moves.
- Caller price rejection/ignored args: seed-1 probe echoed `ignoredArgs:['priceCentsPerHead']` and settled at 120c/head.
- Curve authority: `cullPriceCurve` is called at settlement (`registry-livestock.ts:2211`); helpers have live callers.

## Runtime status
All findings `[SV]`; key claims `[RP]` executed with local Bun 1.4.5 on `seed:'1'`. `[CA]` lens delta is a proxy transform (see stage 8).

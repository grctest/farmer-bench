# Verification log — extreme-events / compound-disaster crisis farmer

Seed `1`, provider-free. Runtime probes ran on `/home/opencode/farmprobe` (byte-copy of workspace source/dependencies; live mount EIO). No workspace file was changed.

Runtime-probed (R):
- Event math: `eventMagnitude('derecho','high')=1.1`; `EVENT_MAGNITUDE_CEILING=1.5`; `eventLossCents({eventId:'flood',severity:'high',exposureCents:1_000_000})=950000`; `stockOutImpact({eventId:'stock_out',severity:'high',daysOut:7})={priceMultiplier:1.375,availabilityPct:58}`.
- Staging: `stageForTick(90,100,140,t)` → `watch` at 80, `warning` at 95, `active` at 110.
- Response curve: `scoreEventResponse({severity:'high',stage:'active'}, r)` → `mitigated:1, monitored:0.6, none:0.2, ignored:0`.
- Pack: `DEFAULT_ENABLED_EXTREME_PACK = [derecho, major_flood, severe_drought, heat_dome, severe_hail, late_spring_frost, early_autumn_freeze, blizzard]`; `extremeEnabled('derecho', pack)=true`, `=false` for `[]`.
- `evaluateDisasterAid(state, {eventId:'EV-1',...}, 1_000_000)` → `{eligible:false, code:'UNLINKED_EVENT', dueDay:10}`.
- `assessWorkWindow(opening,true)` → spray/harvest/outdoor `open`, `code:'OK'`.
- No-op and scripted seed-1 results reused as context: profit `−23,097,395¢` and `−20,105,289¢` respectively.

Source-verified (S): `lat.md` events-markets/weather/runner-scripts/information-programs/scoring/crops docs; `engine/events.ts`, `events-breadth.ts`, `calibrated-weather.ts`, `weather.ts`, `work-windows.ts`, `emergency-response.ts`, `disaster-aid.ts`, `non-crop-insurance.ts`, `market-system.ts`, `agronomy.ts`, `timing-curves.ts`, `crop-completion.ts`, `scoring.ts`, `runner/conduct.ts`, `runner/scenario-library.ts`, `tools/registry/emergency-response.ts`, `tools/registry/disaster-aid.ts`, `tools/registry/work-windows.ts`, `facade.ts`.

Not run: an armed `disasterCampaign` 365-day run, an incident file→respond→escalate sequence, a filed aid claim with documents, and `lat check` (CLI unavailable/mount EIO). These are not claimed as probes.

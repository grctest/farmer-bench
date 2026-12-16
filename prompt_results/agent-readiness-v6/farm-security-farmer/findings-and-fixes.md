# Findings and fixes

## FS-1 (prior High) — High — Alarm investigation has no risk or loss effect
- **Owner:** `src/farmbench/engine/farm-security.ts#investigateSecurityAlarm` (390); consumer gap in `src/farmbench/engine/finance/transfers-night.ts#theftNight` (182) and `#theftDeterrenceFactor` (481).
- **Evidence (source-verified):** investigation sets `alarm.investigated = true` and pays 800 cents. Deterrence reads cameras, controls and patrol stamps only; theft settlement never reads alarms.
- **Impact:** the advertised response work is pure cost; the persona's "answer every alarm" strategy cannot reduce losses.
- **Fix:** make an investigated alarm reduce risk for its site/window - e.g. repair control condition, refresh the site patrol stamp, or suppress the next theft event at that site - and surface the effect in status.
- **Positive regression:** investigating a high alarm before the next theft night lowers the realized loss (or avoids the event) relative to leaving it open.
- **Negative regression:** investigation without an alarm is `UNKNOWN_ID` and posts nothing.

## FS-2 (prior High) — High — The control tree cannot pay back in one horizon
- **Owner:** `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS` (22), `#theftDeterrenceFactor` (481).
- **Evidence (source-verified arithmetic):** full controls cost 605,000 cents; best-case factor ≈0.089 with camera+patrol; max saving per high theft ≈22,775 cents → ≈27 events needed. Without a camera ≈38 events. Theft events are event-system draws; at ordinary frequencies this is a multi-year payback.
- **Fix (design):** lower control costs, raise per-event theft magnitude, or make controls protect valuable assets proportionally (loss scaled by exposed asset value rather than a flat severity), and let investigated alarms add deterrence (FS-1).
- **Positive regression:** a lens comparing protected vs unprotected seed with the published theft rate shows a positive careful-minus-control NAV delta.
- **Negative regression:** with theft disabled, controls change no cash.

## FS-4 (prior F1) — Medium — Theft ignores site scope
- **Owner:** `src/farmbench/engine/finance/transfers-night.ts` line 211.
- **Evidence (source-verified):** `theftDeterrenceFactor` accepts `siteId` and `securityStatusView` uses it, but `theftNight` calls it with no site, so patrol recency is farm-wide.
- **Fix:** settle theft per affected site (event carries a site or asset) and call the factor with that site id.
- **Positive regression:** a patrol at site A does not discount a theft at site B.
- **Negative regression:** single-site farms are unchanged.

## Resolved / not reproduced (re-verified)
- F4 resolved: investigated alarms are pruned above 12 and ids use the high-water sequence.
- Prior F3 not reproduced: the uncovered theft remainder posts to `accounts_payable` and is counted in NAV obligations.

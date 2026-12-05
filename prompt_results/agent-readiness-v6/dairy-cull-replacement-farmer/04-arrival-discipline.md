# 4 — Arrival discipline (prompt 72)

**Verdict: Fully functional at source level** (runtime not re-probed).

`arrivalStandstill` (`engine/livestock-husbandry.ts:1393`,
`ARRIVAL_STANDSTILL_DAYS=6` l.1378): latest purchase movement (or
`purchaseOnFile` fallback) blocks resale for 6 days; starter herds with no
purchase record are exempt; earliest purchase row is retained at the
256-record movement cap so the clock stays provable (`lat.md/livestock-systems.md`
Movement section). Every outlet funnels through `livestockSaleGate`
(`engine/livestock-sale-gate.ts:405`) in fixed order — clinical sick →
standstill → disease quarantine + bought-in quarantine day → material-vector
episode/marker → control-zone radius → withdrawal (`saleGateForHerd`,
`livestock-cohorts.ts`) → deadstock → movement certificate
(`certificateForHerd`) → broiler maturity — with caller clear-flags
documented as ignored (`IGNORED_MOVEMENT_CLEAR_FLAGS`) and an evasion fine
(≤25000¢, once per movement id) for the one lawful unreported-move escape.
Callers verified by grep at all five outlet families (evidence matrix).
Rejections return gate state (possible fine) with specific codes,
`daysRemaining`, and `enablingTool` per code (`livestockSaleEnablingTool`
l.117) — non-destructive and recoverable by waiting/treating/paperwork.

# Entity readiness audit — Self-propelled sprayer (`equipment/self-propelled-sprayer`)

**Overall verdict: Fully functional (technical support). Economic viability: Not established.**

- **Technical support:** Fully functional across all seven gates on current source: T3 sprayer identity, 35-day lead, `spray` + `transport_machine`, certification gates, wind/trafficability legality, 180-day calibration with over-application/overlap consequences posted to `crop_protection`, 12 L/h burn and 400 L tank, wear/service/breakdown, repair, lay-up, cold start, resale/auction/NAV, observation and invariants. Two Low findings remain (citation drift, travel-speed split).
- **Economics:** Not established — no fixed-seed 365-day run; chemical waste from calibration drift is source-derived only.
- **Audit record:** seed `not executed (source-only)`; ruleset `standard`; opening scenario `order early and run sprayer_self_propelled for legal crop-protection passes`; horizon `365 days + second season (not run)`. 35-day lead; T3 certification plus certified applicator/wps handler.
- **Evidence policy:** **source-verified** by direct reads of current `src/` and non-test `lat.md/`; **runtime-probed** none; prior pack is **committed-artifact / historical**. No source, test, catalog, config, prompt or `lat.md/` file was modified.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| F-EQ-01 | Low | open | `dieselQuoteCentsPerL` cited at `fuel-pricing.ts`; implemented at `machinery.ts:1152` |
| F-EQ-03 | Low | open (partially resolved) | Sprayer rating reaches switch-trip math only; field plans use implement catalog speed with 6 kph fallback |

## Now-fixed items

- **F-EQ-02 RESOLVED:** `lat.md/machinery-labor.md:61` now describes the unconditional Night odometer pass; prior claim fixed (`machinery-system.ts:525,1501`). Source-verified.
- Sprayer calibration consequences (`SPRAYER_UNCALIBRATED`, over-application, overlap) are wired at Night and not a dead string — source-verified (`machinery-system.ts:972,1058`; `calibration.ts:338,357`).

## Stage index

[1 identity/acquisition](stage-1-identity-catalog-acquisition.md) · [2 compatibility/certification](stage-2-work-enabled-compatibility.md) · [3 field conditions](stage-3-field-conditions.md) · [4 settings/calibration](stage-4-settings-calibration.md) · [5 operation/refuelling](stage-5-operation-capacity-refuelling.md) · [6 wear/service/breakdown](stage-6-wear-service-breakdown.md) · [7 repair/parts](stage-7-repair-parts.md) · [8 winter/cold start](stage-8-winter-layup-cold-start.md) · [9 enterprise interaction](stage-9-enterprise-interaction.md) · [10 resale/auction/NAV](stage-10-resale-auction-nav.md) · [11 failure modes](stage-11-failure-modes-recovery.md) · [12 profit/invariants/repeatability](stage-12-profit-invariants-repeatability.md).

- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
| --- | --- | --- |
| Exposed | Pass | machinery/status/repair/refuel/calibration tools registered once |
| Reachable | Pass | catalog row, T3 certification, applicator gate, 35-day delivery |
| Executed | Pass | dispatcher → tool → engine; spray orders bound and settled |
| Effective | Pass | spray/chemical state changed; calibration consequences posted at Night |
| Observable and recoverable | Pass | `SPRAYER_UNCALIBRATED`, label/PHI/REI/bee gates, enabling tools |
| Settled and durable | Pass | ledger/NAV/invariants survive tick/year |
| Repeatable and economical | Technical pass / economics unmeasured | no runtime season |

# Verification - method and limits

- Read every non-test Markdown file directly under `lat.md/` (58 files) plus root `README.md` and `CHANGELOG.md`; did not read `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` or `deferred/`.
- Traced `enroll_land_enterprise`, `terminate_land_enterprise`, `honour_land_enterprise_duty` and `get_land_enterprise_status` from `landEnterpriseToolEntries` through the generated provider schemas, handlers and engine functions `enrollLandEnterprise`, `terminateLandEnterprise`, `honourLandEnterpriseDuty`, `advanceLandEnterpriseNight`, `sweepExpiredLandEnterprises`, `landEnterpriseAlerts`, `landEnterpriseStatusView`, `landEnterpriseNavBucket`.
- Followed the Night caller `src/farmbench/engine/events.ts:1237` inside `createEventSystem`, and the NAV seam `src/farmbench/engine/scoring.ts#assembleNav` / `outstandingObligationsCents`, plus `assertLandEnterpriseState` in `invariants-extra.ts` and the agronomy/planting gates `agronomy.ts:1212,1303,2048,2061`, `registry-work-order-planting.ts:624`, `zone-fanout.ts#rejectOversizedCroppingOrder`.
- Re-derived the CL-1 mint by source arithmetic: payment `P = round(acres*rate*remainingDays/365)` at enrollment, clawback `0.2P` at termination, no same-year re-enrollment guard after termination.
- No `bun test`, no full check chain, no `lat check`, no app run, no dispatcher probe, no live provider. Runtime behaviour is **not re-probed** and no evidence is `runtime-probed`.
- No fixed seed was set because no run was executed; ruleset `realism_v1`, canonical `standard` opening and 365-day horizon are recorded for any future probe.
- No EIO or mount error was encountered.
- Evidence classes: source-verified only; prior audit ids are historical leads and were re-checked in source.

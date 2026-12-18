# Stages index — manure lagoon (source-verified, no runtime probe)

Detailed one-document-per-stage reports are linked from [README.md](README.md). This file is a compact evidence-matrix index.

| Stage | Verdict | Primary source anchors |
|---|---|---|
| [1 Identity & registration](stage-01-identity-registration.md) | Pass | `manure-storage.ts:89-93,318-340,343-391`; `tools/registry/manure-storage.ts:120-176` |
| [2 Daily generation & storage](stage-02-daily-generation-storage.md) | Pass | `manure-storage.ts:447-466,528-701`; `finance-system.ts:48,186`; `livestock-tick.ts:1650` |
| [3 Hauling, compost, land return](stage-03-hauling-compost-land-return.md) | Pass | `manure-storage.ts:747-1153`; `soil-amendments.ts:222-377`; `tools/registry/manure.ts:47-89` |
| [4 Compliance & deadlines](stage-04-compliance-deadlines.md) | Pass | `manure-management.ts:17-25,45-56,63-76`; `compliance.ts:574,628-781`; `tools/registry/compliance.ts:65-244,483-550` |
| [5 Application gates & setbacks](stage-05-application-gates-setbacks.md) | Pass (F-02 scope gap) | `manure-application.ts:37-97,140-204,560-684`; `tools/registry/manure.ts:300-780` |
| [6 Live path vs advisory](stage-06-live-path-advisory.md) | Pass | `finance-system.ts:186`; `manure-storage.ts:91,596`; labelled estimators in `tools/registry/manure-storage.ts:216-222` |
| [7 Observation & alerts](stage-07-observation-alerts.md) | Pass (M-04 resolved) | `observe.ts:3847-3934`; `observe-views.ts:5062`; `tools/registry/field-work.ts:973-985` |
| [8 Failure modes & recovery](stage-08-failure-modes-recovery.md) | Pass except spreader gap (F-02) | `manure-storage.ts:572-700`; `waste-system.ts:379-540`; `tools/registry/manure.ts:325-576` |
| [9 Profit, invariants, repeatability](stage-09-profit-invariants-repeatability.md) | Tech supported; economics not verifiable | `state/manure-invariants.ts:322-375`; `state/invariants-extra.ts:1376-1419`; `scoring.ts:789-837` |

Overall: **Fully functional** (core loop), with 1 Medium and 1 Low drift; economics not re-probed. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

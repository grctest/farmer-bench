# Verification

## What was verified

- `requestConsultation` debits a balanced ledger entry and records the arrival night.
- `advanceConsultationNight` is driven from the Night path (`finance-system.ts:196`) and holds replies until arrival.
- Topics are restricted by `SPECIALIST_TOPICS`; suggestions are a closed enum.
- The per-specialist cap is applied per year in the request path.

## What was not verified

- No fixed-seed 365-day dispatcher probe was run (not authorized). Runtime is **not re-probed**.
- No test suite, check chain, model provider or lat CLI was run.

## rg queries used

```bash
rg -n "requestConsultation|advanceConsultationNight|consultationAlerts|imageryAlerts|adviceAlerts" src/farmbench
```

## Evidence summary

| Symbol | Class | Location |
|---|---|---|
| `SPECIALISTS` | source-verified | `engine/consultation.ts:35` |
| `requestConsultation` | source-verified | `engine/consultation.ts:306` |
| `advanceConsultationNight` | source-verified | `engine/consultation.ts:527` |
| Night caller | source-verified | `engine/finance-system.ts:196` |
| `consultationAlerts` | source-verified | `engine/consultation.ts:1330` |
| `manage_consultation` | source-verified | `tools/registry/consultation.ts:39` |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime marked not re-probed.

## Enhancement pass

Re-verified every material claim against current source; no runtime was run, so all evidence stays source-verified.

- Re-verified: `requestConsultation` fee derivation and balanced ledger post (`engine/consultation.ts:400-476`); year-scoped per-specialist cap (`:391-399`) versus all-time status/alert counts (`:1335-1336`, `tools/registry/consultation.ts:187-191`); duplicate-brief window (`:367-379`); `consultEnablingTool` `no_action` literal (`:1123-1124`) and its alert/status copies (`:1354`, `:1373`, registry `:225`); Night caller (`engine/finance-system.ts:196`); alert delivery (`engine/observe-views.ts:3412`).
- Newly checked: consultation id allocation (`engine/consultation.ts:437`), cancel path (`:1412-1529`), unique-id invariant (`engine/state/invariants-extra.ts:1328-1331`) and the post-invoke invariant gate (`runner/dispatcher.ts:1518-1534`) - these yield NEW-01.
- Could not verify: a full-season run showing the fee, arrival night, scope and cap end-to-end, and a live cancel/rebook sequence. Runtime **not re-probed**; the fixed setup above would be the probe configuration if authorized.

Queries used (grep/read only):

```text
grep: consultationAlerts / advanceConsultationNight / assertConsultationState
grep: reputationServiceFeeMultiplier / counterpartyReputationMultipliers
read: engine/consultation.ts (full), tools/registry/consultation.ts (full),
      engine/state/invariants-extra.ts:1300-1419, runner/dispatcher.ts:1480-1539
```

Evidence classes: 1 new finding source-verified (NEW-01); 3 original findings source-verified (confirmed). 0 committed-artifact, 0 runtime-probed, 0 historical.

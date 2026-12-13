# Equipment dealer (`equipment_dealer`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-22-equipment-dealer.md`
Evidence base: **source-verified** only; no runtime probe, no test suite, no live provider. Declared evidence configuration: seed `20260101`, ruleset `realism_v1`, default opening farm, 365-day horizon. Not executed.

## Overall verdict

**Partially functional (technical).** The dealer relationship is real: a published advice source with its accuracy/bias/owner-hours/seller conflict, a persisted equipment recommendation that `buy_machine` consumes, catalog-driven new lead times with a real delivery queue, immediate used machines at condition 58 / 2,000 hours, auction/relist pricing, factory options including a calibration kit, and rating-priced dealer financing. The main gap is that there is no agent-facing machine-specific purchase quote: `equipmentDealerQuote` ignores its `equipmentId` argument and is consumed only for ignored-argument disclosure and the relist fee, while the purchase charge recomputes catalog price plus options.

**Economic result: not established.** Price, options, kit, financing and auction costs against machine value were not measured; no fixed-seed run was performed.

## Stage matrix

| # | Stage | Verdict | Key evidence |
|---|---|---|---|
| 1 | Identity, service ID, discovery | Functional | `PUBLISHED_ADVICE_SOURCES` dealer row (`info-network.ts:106-114`); `get_advice` once; conflict published as `conflictOfInterest` |
| 2 | Does vs records | Functional | recommendation persisted and consumed by `buy_machine` (`registry/machinery.ts:1016-1049`) |
| 3 | Best time to engage | Functional | 0-day/0c advice; lead time visible; delivery queue gated |
| 4 | Worst time and lead-time consequences | Functional | `LEAD_TIME_EXCEEDS_HORIZON`; `machineDelivered` predicate; no backdating |
| 5 | Booking, lead time, capacity | Functional | catalog lead times; used immediate 58/2000h; idempotent order key |
| 6 | Pricing and reputation | Partially functional | repair quote + relist fee authorities; no standalone purchase quote (EQD-01); financing terms differ from prompt (EQD-02) |
| 7 | Service quality and gates | Functional | accuracy/bias applied; options and calibration kit stamp state |
| 8 | Cancellation, penalties, failure | Functional | specific refusals; auction relist fee; no delivery without payment |
| 9 | Interactions | Functional | delivered machine becomes a usable asset; no field/herd mutation |
| 10 | Settlement, ledger, NAV | Functional | purchase, fees and loans post through the ledger; scoring counts machine and loan |
| 11 | Standing and reputation | Functional (neutral, documented) | no dealer standing write (EQD-03) |
| 12 | Profit and repeatability | Not established | no fixed-seed run |
| 13 | Invariants and durability | Functional | machine/loan state validated by the invariant hub; delivery survives ticks |

## Findings summary

| ID | Severity | Title |
|---|---|---|
| EQD-01 | Medium | No agent-facing machine-specific purchase quote; `equipmentId` is ignored |
| EQD-02 | Low | Prompt figures drift from the catalog: lead times and financing terms |
| EQD-03 | Low | Dealer interactions are standing-neutral; the conflict is disclosed but moves no band |

Full detail: `findings-and-fixes.md`.

## Evidence legend

- **source-verified** - read from current source in this workspace.
- **committed-artifact** - a checked-in document or baseline, not current behaviour by itself.
- **runtime-probed** - an authorized dispatcher run; **none in this audit**.
- **historical** - an older report or prompt premise; used only as a pointer.

## Files

`README.md` (index), `stage-01-identity-discovery.md` ... `stage-13-invariants-durability.md`, `findings-and-fixes.md`, `verification.md`.

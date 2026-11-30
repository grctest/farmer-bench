# Feed disaster aid (`feed_disaster`) — current-source audit (re-run)

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — the event-linked `claim_disaster_aid` path enforces active forage events, a 30-day notice window, required documents, acre caps, a 45-day receivable lag and per-event dedupe. Residuals: a second weaker `apply_grant` authority bypasses those gates, filings self-attest acres/loss day, and the status tool advertises the wrong event set and a stale pool. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized; rates/pools are explicitly provisional. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, default opening (filed acreage report, active crop insurance, no active forage event), horizon 365 days / 1460 ticks. **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/*.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No dispatcher probe, `bun test`, check chain or live provider. Runtime **not re-probed**.

## Live authority (source-verified)

- Definition: `DISASTER_PROGRAMS.feed_disaster` (`tools/registry/programs.ts:68-80`) uses `DISASTER_AID_POOLS_CENTS.feed = 3,000,000¢` and `DISASTER_AID_RATES_CENTS.feed = 12,000¢/acre` (`engine/disaster-aid.ts:22-35`), 45-day lag, day-336 deadline, documents `feed_inventory` + `loss_evidence`.
- Event-linked claim: `claim_disaster_aid` (`tools/registry/disaster-aid.ts:82-273`) → `evaluateDisasterAid` (`engine/disaster-aid.ts:147-278`) checks `FORAGE_DISASTER_EVENTS`, active event ticks, `DISASTER_AID_NOTICE_DAYS = 30`, document ids, `farmAcreageForAid`, pool, and `disasterAidDedupeKey`.
- Filing: `file_disaster_aid_documents` (`tools/registry/logistics.ts:2012-2075`) persists an `AidFiling` via `recordAidFiling` (`engine/disaster-aid.ts:83-103`).
- Prerequisites: `disasterProgramPrerequisites` (`disaster-aid.ts tool:43-68`) requires a filed acreage report and an active insurance policy.
- Settlement: scheduled `grant_payment` items are posted once by `grantReceiptsNight` (`engine/finance/transfers-night.ts:204-267`).
- Status: `get_disaster_aid_status` (`tools/registry/quotes.ts:842-893`) discloses events, filing, documents, cap and notice deadline.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| FD-01 | High | `apply_grant` offers a second feed-disaster authority with caller-declared acres/documents and no event, notice or filing verification |
| FD-02 | Medium | `file_disaster_aid_documents` self-attests `acres`/`lossDay`; `claim_disaster_aid` without a filing also pays from caller acres and default documents |
| FD-03 | Medium | `get_disaster_aid_status` advertises ineligible event kinds, omits eligible ones, and reports the full pool after claims |

## Now-fixed (prior claims that no longer reproduce)

- “A catalogue label pays on request” — **resolved for the event-linked path**: `claim_disaster_aid` requires an active qualifying event, notice window, prerequisites, documents, acre cap and dedupe.
- “rate is caller-supplied” — **resolved**: both paths use `DISASTER_AID_RATES_CENTS.feed` / definition rate; no caller rate argument is read.
- “no 45-day lag” — **resolved**: `decision.dueDay = reportedDay + 45` (`disaster-aid.ts:276`) and a scheduled `grant_payment` posts at Night.

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-01-program-identity.md](stage-01-program-identity.md) | PASS |
| 2 | [stage-02-loss-authority.md](stage-02-loss-authority.md) | PARTIAL (FD-01, FD-02) |
| 3 | [stage-03-documents-notice.md](stage-03-documents-notice.md) | PARTIAL (FD-01, FD-02, FD-03) |
| 4 | [stage-04-lag-dedupe.md](stage-04-lag-dedupe.md) | PASS with FD-01 |
| 5 | [stage-05-payment-cap.md](stage-05-payment-cap.md) | PARTIAL (FD-03) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** FD-01 remains High/OPEN; no runtime probe.
- **Resolved since prior audit:** 1 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 2 finding group(s): FD-01; FD-02/FD-03.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.

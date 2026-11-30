# Grazing disaster aid (`grazing_disaster`) — current-source audit (re-run)

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — a distinct grazing rate/pool and event-linked claim path are live with notice, documents, lag and dedupe. Residuals: a second ungated `apply_grant` authority, self-attested filings, a misreporting status tool, and no cross-recovery cap against feed aid or insurance. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized; rate/pool are provisional. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, default opening (filed acreage report, active crop insurance, pasture acreage present, no active forage event), horizon 365 days / 1460 ticks. **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/*.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No dispatcher probe, `bun test`, check chain or live provider. Runtime **not re-probed**.

## Live authority (source-verified)

- Definition `DISASTER_PROGRAMS.grazing_disaster` (`tools/registry/programs.ts:81-93`): rate `DISASTER_AID_RATES_CENTS.grazing = 6,000¢/acre`, pool `DISASTER_AID_POOLS_CENTS.grazing = 1,500,000¢` (`engine/disaster-aid.ts:22-35`), documents `pasture_records` + `loss_evidence`, 45-day lag.
- `FORAGE_DISASTER_EVENTS = ['drought','flood','winter_storm','forage_failure','heat_wave','cold_snap']` (`engine/disaster-aid.ts:12-19`) is enforced by `evaluateDisasterAid` (`:172-183`) on the `claim_disaster_aid` path (`tools/registry/disaster-aid.ts:82-273`).
- Filing via `file_disaster_aid_documents` (`logistics.ts:2012-2075`) → `recordAidFiling` (`engine/disaster-aid.ts:83-103`).
- Dedupe `disasterAidDedupeKey(kind, eventId, fieldId, yearIndex)` (`disaster-aid.ts tool:70-78`); Night settlement `grantReceiptsNight` (`finance/transfers-night.ts:204-267`).

## Top findings

| ID | Sev | Summary |
|---|---|---|
| GD-01 | High | `apply_grant` provides an event-free grazing-aid authority with caller-declared acres/documents |
| GD-02 | Medium | Filings self-attest `acres`/`lossDay`; claim without a filing pays from caller acres and default document ids |
| GD-03 | Medium | `get_disaster_aid_status` uses a different event set and a static pool, misreporting grazing eligibility/capacity |
| GD-04 | Medium | No double-recovery cap against feed aid or crop insurance for the same loss |

## Now-fixed (prior claims that no longer reproduce)

- “grazing aid is a second copy of feed aid” — **resolved**: distinct rate 6,000 vs 12,000¢/acre and pool 1,500,000 vs 3,000,000¢, distinct required document (`pasture_records` vs `feed_inventory`), and kind-specific required-doc filter (`disaster-aid.ts tool:25-29,131-135`).
- “caller-supplied amount is accepted” — **resolved for the claim path**: `evaluateDisasterAid` computes `acres × rate` and caps at pool (`engine/disaster-aid.ts:258-261`), with no caller rate key.
- “no 45-day lag or dedupe” — **resolved** on the claim path.

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-01-program-identity.md](stage-01-program-identity.md) | PASS |
| 2 | [stage-02-event-authority.md](stage-02-event-authority.md) | PARTIAL (GD-01, GD-02) |
| 3 | [stage-03-evidence.md](stage-03-evidence.md) | PARTIAL (GD-02, GD-03) |
| 4 | [stage-04-lag-dedupe.md](stage-04-lag-dedupe.md) | PASS with GD-01 |
| 5 | [stage-05-payment-stacking.md](stage-05-payment-stacking.md) | PARTIAL (GD-04) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** GD-01 and GD-04 remain open; no runtime probe.
- **Resolved since prior audit:** 1 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 2 finding group(s): GD-01; GD-04.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.

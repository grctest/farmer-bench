# Verification — compost windrow

Scope: source-only; no `bun test`, check chain or model provider; no dispatcher probe authorized.

| Check | Method | Result |
| --- | --- | --- |
| `COMPOST_TURNS_REQUIRED = 3`, `CURE_DAYS = 60`, `FINISHED_SHARE = 0.55` | `manure-storage.ts:95-97` | Pass — source-verified |
| `MAX_COMPOST_WINDROWS = 12`; collection distinct from kinds | `:103,117` | Pass — source-verified |
| Windrow build/turn/cure live | `:772,839`; Night `:582-598` | Pass — source-verified |
| `applyFinishedCompost` → `applySoilAmendment` | `:885-900` | Pass — source-verified |
| Calibrated winter gate + variance (dated fix) | `:885-900`; `manure-application.ts#manureVarianceActive` | Now-fixed — source-verified |
| Labour hours recorded | `:99-101,592-596,839-870` | Pass — source-verified |
| Labour charged / capacity-gated by tool | `tools/manure-storage.ts:160-190` no gate | **M-07** — source-verified |
| Guardrail helpers live | callers above | Now-fixed — source-verified |
| Field-scout read | none found | **M-04** — source-verified |
| Named caps in invariant | literals 12/12/24 | **M-05** — source-verified |
| Fixed-seed 365-day terminal state / profitability | not re-probed | **Not verifiable** |

Evidence: **source-verified** throughout; **committed-artifact** for catalog JSON; **runtime-probed = none**.

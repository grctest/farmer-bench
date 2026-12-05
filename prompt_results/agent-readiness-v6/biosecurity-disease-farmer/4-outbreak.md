# Stage 4 — Outbreak (Night disease/SEIR → report → standstill order)

Gate verdict: **Partially functional** (source-verified). Natural outbreak engine is live; reportable-order path is caller-creatable (High BF-A) — the prompt's "distinguish live outbreak from caller-created order" fails for 9 of 10 reportable pathogens and weakly for HPAI.

## Evidence matrix

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| Night disease | — | `advanceHerdDisease` aggregate; `advanceAnimalsSeir` per-head where detail seam exists | infection/quarantine/prevalence/mortality folds | `advanceHerdForTick` (`livestock-tick.ts:1090-1121`, `night` only), via `livestock.ts:536` tick | `herd.disease`, individuals SEIR | `HERD_INFECTION` notice | mortality-implicit value loss in tick | `engine/livestock-disease.ts:188-358`; `engine/livestock-cohorts.ts#advanceAnimalsSeir` (existence via tick callers) | source-verified | Executed |
| `manage_livestock action=report_disease|reportable_disease|disease_order` M/A/E | followups `:1405-1407` | `reportDiseaseFollowup`→`orderStandstill` | replaces `herd.disease` with order (30d calibrated / swine trace-back days) | decremented by Night | disease + radii/milk-hold | `STANDSTILL_ORDER` notice, order payload | none (no fee) | `registry-livestock-followups.ts:386-501`; `engine/livestock-reportable.ts:201-269 orderStandstill` | source-verified | **Effective ✗ provenance (BF-A)** |
| Closed pathogen sets | — | `REPORTABLE_PATHOGENS` (10), `NATURAL_NOTIFIABLE_PATHOGENS`, `HERD_PATHOGENS` (natural draw) | — | natural draw picks from `pathogensForHerd` | — | validation lists reportables on rejection | — | `livestock-reportable.ts:17-65`; `livestock-disease.ts:273-358` | source-verified | Exposed |

## Trace

- Natural engine: no-disease herd rolls daily risk from annual 0.02 scaled by density/housing/vaccination/programme/introduction (`:288-295`); hit stamps severity 0.3, 14d, quarantined, prevalence seed. Poultry HPAI separate draw only when `poultryHpaiDrawEnabled:true` (tick passes true, `:1118`) — 14d quarantine, **no controlZoneMiles stamped** on natural draw (zone only from `orderStandstill`). Dairy HPAI added pathogen triggers milk hold dating (`:353-355`). Active disease decrements 1/Night, severity −0.01, prevalence incidence/recovery; cleared at ≤0 with no vet act.
- Detail seam: with cohorts/individuals, per-head SEIR prevalence replaces aggregate (never layered) in tick (`livestock-tick.ts:754-765,1136ff`) — verified design/code comments + branch.
- **BF-A core:** `reportDiseaseFollowup` gates only `high_path_ai` (`:404-416`: live outbreak OR non-empty `evidenceArtifactId` string — artifact never looked up in state/inventory/notices). Every other reportable (`foot_and_mouth, tuberculosis, brucellosis, anthrax, scrapie, bse, asf, prrs, respiratory`) on a healthy herd goes straight to `orderStandstill` → 30d (swine: calibrated trace-back days) quarantine + radii, then depopulation eligibility (stage 6). Non-reportable notifiables (`enteric/mastitis/lameness`) also accepted with caller `standstillDays/severity` (clamped ≥1d / 0.1–1) — a caller can quarantine own herd at will (self-harm only) but reportable path pays indemnity.
- Calibrated hardening that does hold: reportable `standstillDays/severity/milkHoldDays` caller values ignored+echoed (`:418-436`); HPAI severity forced 1/0.6 by calibrated depopulate flag; swine/poultry radii state-owned (`livestock-reportable.ts:237-252`).
- Re-reporting: calling report again overwrites `herd.disease` wholesale (new 30d clock, severity reset) — no already-under-order guard; notice id via `uniqueNoticeId` avoids collision.

## Gate assessment

Executed ✓ Night, Effective ✗ provenance (BF-A), Observable ✓ notice+payload, Settled n/a, Repeatable ✓ (order can be re-imposed repeatedly — feeds BF-A loop until herd gone).

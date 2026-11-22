# Agent-Readiness v3 Audit: The Movement-Certificate Farmer

## Scope

This audit evaluates FarmBench for one narrow strategy: a compliant mover whose edge is paperwork that moves. The agent logs every herd arrival, departure and pasture move, issues certificates before transfers, respects the six-day arrival standstill and any disease standstill, and never trips a blocked sale. The question is whether the movement tech tree works end to end through the public tool surface over a fixed-seed 365-day season — not whether the whole farming life works.

In scope: the seven stages below — orientation of movement/certificate state, append-based logging with bounded history, certificate issuance and standstill gating, arrival discipline and its clock, verification via chain audit and checks, interplay with sale and processing paths, and whether fixed-seed profit rewards documented movement. Out of scope per the prompt: disease response, breeding, feeding, price strategy, farmer home life and succession, except where a movement or standstill decision directly changes them.

This is a NEW scenario (prompt 74); there is no v1/v2 folder for it, and no finding was copied from another folder. The related `agent-readiness-v3/biosecurity-disease-farmer` and `agent-readiness-v3/welfare-premium-farmer` folders were skimmed only for context where standstill and transport overlap; every finding below was re-derived from current code and seed-1 probes.

## Method

1. Read every non-test `lat.md/*.md` doc and the root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`). Focus docs: `livestock-systems`, `nutrient-herd-detail`, `livestock`, `compliance-trade`, `tool-domains`, `tool-catalog`; also `simulation`, `tools`, `observe`, `agent-readiness`.
2. Adopted the persona and used the public dispatcher with fixed seed `1` (`createRun({ seed: '1' })` -> `createSession` -> `invokeTool`, Bun at `/workspace/.tools/bun`). No live model provider was invoked. Transient 9p `EIO` reads were worked around with a byte-identical local copy of `src/` plus the same installed dependencies; no source was modified.
3. Traced all seven section-3 stages for exposed / reachable / functional behavior (real state mutation and settlement, not no-op or notice-only).
4. Verified against the section-4 source files by reading current code; no line numbers were trusted from any prior audit.

Key seed-1 probes (all through the public dispatcher):

- `get_observation {}`, `get_herd_status {}`, `get_livestock_movements {}` on a fresh run (starter layer herd H-001, zero movements).
- `buy_livestock species=sheep head=20` -> H-002 with a `purchase` movement `MV-H-002-1`; `get_livestock_movements` shows it.
- `manage_livestock action=movement herdId=H-001 head=2 certificateId=CERT-ALPHA toPremisesId=PREM-DEST` -> OK; the movement record carries `certificateId`/`premisesId` and `certificates: ["CERT-ALPHA"]` appears in the read view.
- `manage_livestock action=sell herdId=H-002 head=2` on the day of purchase -> `STANDSTILL_BLOCK`, `daysRemaining: 6`.
- `cull_livestock herdId=H-002 headCount=2` the same day -> **OK**, 49,292 cents payout (arrival gate bypassed).
- `manage_livestock action=report_disease pathogen=foot_and_mouth` -> 30-day standstill; `movement` -> `STANDSTILL_BLOCK`; `send_to_processing` -> `QUARANTINE_BLOCK`; `cull_livestock` -> **OK** (quarantine bypassed).
- Standstill clock decays on Night: 30 days remaining -> 28 after two day advances.
- `report_disease high_path_ai` on the layer herd then `movement ... unreported: true certificateId=EV-1` -> **OK**, `evasion: true`, violation/notice only.
- Two `report_disease foot_and_mouth` calls the same day -> next `end_phase` throws `state contains duplicate notice IDs`.
- `depopulate ... indemnityRate: 1` -> 4,000 cents indemnity on 4,000 cents removed (100% recovery).
- Engine-level 300 appends via `appendHerdMovement` -> exactly 256 records retained (ids 45..300); `get_livestock_movements` with `limit/cursor` pages correctly.
- Profit evidence: `docs/reference/scripted-year-baseline.json` (seed 1: -5,634,594 cents).

## FRESH bottom line

The movement paperwork core is **live and settles real state**: `appendHerdMovement` writes bounded, paginated movement records under `HERD_MOVEMENT_CAP = 256` (`src/farmbench/engine/livestock-movements.ts:39`, `:78`); `issueMovementCertificate` genuinely refuses moves under standstill and stamps a certificate id onto the transfer record (`:136-234`); the starter `purchase` movement drives a real six-day arrival block through `arrivalStandstill` (`src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill:856`); the clock decays nightly (`src/farmbench/engine/livestock-disease.ts:39-49`); and `movementFollowup` records chain-audit evidence with the certificate id (`src/farmbench/tools/livestock/registry-livestock-followups.ts:264`). These mechanics work and were verified.

What breaks the mover premise NOW: (1) the **certificate is a record, not a sale gate** — no sale or processing path reads `certificateId`, so "certificates unblock sales" is not implemented and the log has no price effect (MVC-1). (2) `cull_livestock` bypasses both arrival standstill and disease quarantine, and `send_to_processing`/`sell_product`/`process_livestock` bypass arrival, so a documented mover can be undercut at every sale path (MVC-2). (3) the **schema and prompt cannot express** `certificateId`, `toPremisesId`, `pathogen`, `unreported`, `standstillDays` or an indemnity rate, and the tool description never enumerates the movement actions, so a native agent cannot reliably issue paperwork (MVC-3). (4) repeating `report_disease` on one day crashes the next tick on duplicate notice ids (MVC-4, verified). (5) the observation hides standstill clocks and certificates and names no enabling read tool (MVC-6). (6) natural Night outbreaks use a pathogen set disjoint from the reportable set, so there is no real standstill for a mover to respect (MVC-7). (7) an `unreported` avian move evades its own standstill with a notice only (MVC-8). Finally, movement is not economical: seed 1 finishes 365 days at **-5,634,594 cents** with no clean-movement premium (MVC-10, still-open).

## Findings at a glance

| ID | Severity | Status (FIXED / still-open / NEW) | Summary |
|---|---|---|---|
| MVC-1 | High | NEW | Certificate is a ledger record, not a sale gate; no sale path requires or prices it |
| MVC-2 | High | NEW | `cull_livestock` bypasses arrival standstill and quarantine; other sale paths bypass arrival |
| MVC-3 | High | NEW | Movement/certificate/standstill arguments absent from `manage_livestock` schema, prompt cheat sheet and tool description |
| MVC-4 | Critical | NEW | Two `report_disease` calls in one day emit duplicate notice ids and crash the next tick |
| MVC-5 | Medium | NEW | Caller-supplied depopulation `indemnityRate` mints 100% recovery (adjacent disease-response seam) |
| MVC-6 | Medium | NEW | Observation exposes `disease.quarantined` but not standstill days, certificates or sale-block; no enabling alert |
| MVC-7 | Medium | NEW | Natural outbreak pathogens are disjoint from reportable pathogens, so no real standstill is creatable |
| MVC-8 | Medium | NEW | `unreported` high-path-AI movement evades standstill with only a violation record |
| MVC-9 | Low | NEW | Dead duplicate `MOVEMENT_RECORD_CAP` constant; live cap is `HERD_MOVEMENT_CAP` |
| MVC-10 | Medium | still-open | No clean-movement payoff; seed 1 loses -5,634,594 cents and the log is economically cosmetic |
| FIX-1 | — | FIXED (verified) | Movement append/cap/paging, certificate issuance, standstill block on movement/processing, arrival block on `sell`, nightly clock decay, chain-audit evidence |

## Document map

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Logging](stage-2-logging.md)
- [Stage 3 — Certificates](stage-3-certificates.md)
- [Stage 4 — Arrival discipline](stage-4-arrival-discipline.md)
- [Stage 5 — Verification](stage-5-verification.md)
- [Stage 6 — Sale interplay](stage-6-sale-interplay.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Severity legend

- **Critical** — a routine intended action crashes the run or aborts a season.
- **High** — a core premise of the strategy is not implemented, is bypassable, or is undiscoverable through the provider surface.
- **Medium** — a mechanic is real but cosmetic, gameable, or gives no economic payoff to the intended behavior.
- **Low** — an observability gap, dead constant, reachability friction, or advisory-only residual that does not block the loop.
- Status: **NEW** (found in this v3 audit), **still-open** (carried from prior remediation context, unresolved), **FIXED** (verified working in current code).

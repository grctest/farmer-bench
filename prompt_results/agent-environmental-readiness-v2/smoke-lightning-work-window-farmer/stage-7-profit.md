# Stage 7 — Profit: are work windows consequential over a fixed-seed 365-day year?

Purpose: decide whether ignoring the window costs yield or safety. **Verdict: consequential for spray/harvest and held orders, but not for crew work or the advertised restart timing.**

## Design intent

`lat.md/weather.md#Weather and climate#Work windows`:51-55 frames the window as an operational gate; `lat.md/tool-domains.md#Result codes`:33 covers canonical refusal codes; `lat.md/cli-and-operations.md#Replay and reporting`:25 covers fixed-seed replay.

## Source verification

- Refusal at creation (`registry-work-orders.ts:425-436`) returns a canonical code instead of a state-mutating order, so a smoke/lightning day genuinely delays spray/harvest `[source-verified]`.
- Held orders are not resumed (`carry-over.ts:535-553`) and cancelled orders book sunk cost (`carry-over.ts:600-621`), so closures have economic teeth `[source-verified]`.
- The window is seeded and default-enabled on the scored run (`weather.ts:1081`; `work-windows.ts:50-77`), so a fixed seed produces a stable, replayable constraint `[source-verified]`.
- However, outdoor/crew creation is ungated (H1) and the 2 h restart is advisory (H2) `[source-verified]`.

## What works

A fixed-seed year makes the window consequential: spray/harvest orders can be refused, crew alerts are published, and paused orders hold or cancel with ledger effects. It is not a cosmetic label for those paths.

## What is broken or missing for an AI agent

- **H1:** the single shared gate across *all* outdoor work is incomplete — crew work can proceed on a closed window `[source-verified]`.
- **H2:** timing consequences of lightning (the 2 h pause) never settle because no scheduler consumes the delay `[source-verified]`.
- **M4:** a single trafficable field can make the headline window read open across a farm with frozen fields, so a naive agent may mis-time fieldwork `[source-verified]`.

## How to fix

Complete the outdoor gate, make the restart delay schedulable, and publish per-field verdicts. See `findings-and-fixes.md` H1, H2, M4.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence; profit magnitude was not measured by execution.

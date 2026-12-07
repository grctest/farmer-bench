# Findings and fixes — cut flowers

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

## Resolved since prior audit
No prior cut-flowers consequence report existed under `prompt_results/`, so there are no old findings to resolve or carry.

## Open findings

### CF-01 — Frost hardiness is provisional for `cut_flowers` (Medium, calibration gap)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/water-rights.ts:1175` (`cut_flowers: 2`), listed in `FROST_HARDINESS_PROVISIONAL_CROP_IDS` (`:1192`).
- **Why it matters:** frost damage to a flowering stand is priced from an uncalibrated 2 °C threshold; the code discloses provisional status, but a wrong threshold mis-prices a real loss.
- **Exact fix:** source a hardiness value for the actual flower species mix and replace the provisional entry, or scale the damage by a published band.
- **Positive regression:** -1 °C night on a flowering stand → frost loss > 0 and a disclosed provisional flag.
- **Negative regression:** +5 °C night → zero loss.

### CF-02 — Stale prompt symbol references (Low)
- **Evidence class:** source-verified.
- **Location:** prompt §3 cites `flowerCutHoursForAcres`/`flowerCutCycleForYear`; `flowerCutCycleForYear` is live (`crop-completion.ts:1410`) and cut-hours pricing is live (`:1528`), but the exact definitions live in `crop-zones.ts`/`flower` modules rather than where the prompt implies.
- **Why it matters:** documentation drift can mislead a later auditor.
- **Exact fix:** update the audit map in `lat.md` (not this prompt) to point at the current symbols.
- **Positive regression:** `lat` reference resolves to the live symbol.
- **Negative regression:** no dangling reference.

### CF-03 — Surplus is unsellable once the seeded demand cap is met (Low, economic)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/flower-enterprise.ts:219` (seeded cap), `:297` (`CAPACITY_EXCEEDED`).
- **Why it matters:** the cap is a random draw per crop/year; a large harvest can exceed it and the remainder must be culled/disposed at cost.
- **Exact fix:** surface projected headroom in the cut-window alert so the agent can stop cutting or hold for a later demand year; keep the cap authoritative.
- **Positive regression:** harvest beyond cap → `CAPACITY_EXCEEDED`, remainder disposed once with cost.
- **Negative regression:** harvest within cap → full settlement.

## Non-findings
- Cut counter, cooler gate, persisted-grade settlement, cull refusal and demand-cap enforcement are implemented and source-verified.

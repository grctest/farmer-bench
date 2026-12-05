# Colostrum-and-neonatal farmer — audit index (67)

Source-first audit of `prompts/scenario-prompts/67-colostrum-neonatal-farmer.md`.
Runtime **not re-probed** (no tests, lint, typecheck, dispatcher run, or shell);
every material claim is labelled **source-verified**, **committed-artifact**,
**historical**, or (none) **runtime-probed**. No source, test, catalog,
configuration, prompt, or `lat.md/` file was modified; writes are only under
`prompt_results/agent-readiness-v6/colostrum-neonatal-farmer/`.

Run parameters: none executed. Intended persona seed example is `--seed 1` with a
365-day horizon (prompt §2); no seed, opening scenario, or profitability result is
claimed from this audit. Single-mode note: `README.md:13` and
`lat.md/livestock.md` (“Herds”) state one ruleset (`realism_v1` physics as
baseline, individual detail via `resolveRunConfig`); the prompt’s
`standard` vs `realism_v1` wording is therefore read as historical framing.

## Verdict

- **Overall: Partially functional** (source-verified trace; runtime success not claimed).
- **Technical support:** the neonatal loop is wired registry → handler → tick →
  mortality/sale gates (see stage docs), with Medium defects in dose/count
  integrity, lost-calf colostrum banking, and nightly-copper settlement.
- **Economic viability:** **Not verifiable** from this audit. Colostrum itself
  posts no cost (CN-D, still open), so timely-vs-missed has no cash trace; the
  surviving-head leg is bounded by `newbornShare*(1-cover)*0.02` per Night in
  `livestock-tick-helpers.ts#finalizeHerdTick` inputs. Neither generic reference
  profitability (`README.md:3`, scripted driver unprofitable on seeds 1–3 as
  published) nor one seed establishes this persona.

## Documents

| Stage (§3) | Doc | Stage verdict |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Partially functional |
| 2 Colostrum | [02-colostrum.md](02-colostrum.md) | Partially functional |
| 3 Minerals | [03-minerals.md](03-minerals.md) | Partially functional |
| 4 Copper safety | [04-copper-safety.md](04-copper-safety.md) | Partially functional |
| 5 Dystocia | [05-dystocia.md](05-dystocia.md) | Partially functional |
| 6 Survival accounting | [06-survival-accounting.md](06-survival-accounting.md) | Partially functional |
| 7 Profit | [07-profit.md](07-profit.md) | Not verifiable |

Findings ranked with exact fixes and proposed ± regressions:
[findings-and-fixes.md](findings-and-fixes.md). Method, §1 lat inventory, and
limits: [verification.md](verification.md).

Prompt-note guardrail honoured: CN-A (`COLOSTRUM_WINDOW_DAYS=2`,
`resetColostrumForYear`), CN-B (`mineralStatus` in `get_herd_status`), CN-C
(`assessCopperRisk`, 28-day withdrawal), CN-E (dam-side dystocia published),
CN-F (weaned-head sale/NAV) were **not** re-reported as open; each was
re-confirmed at its current symbol. CN-D was confirmed still open at
`registry-livestock-followups.ts#colostrumFollowup`.

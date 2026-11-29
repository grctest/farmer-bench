# weather-fly-lameness farmer — audit index (re-run)

**Lens:** Hot months drive fly-strike and wet months drive footbath/lameness pressure; shearing gives heat and fly relief.

**Verdict:** Husbandry penalties and shear relief are live, but a footbath can silently opt a herd into the full parasite programme, unmanaged fly-strike is sheep-only, hygiene does not touch lameness, and no lameness risk is observed. 4 open findings (1 high, 3 medium); three prior items resolved.

Re-run against current `src/` and `lat.md` at working tree `b170effb`. All deliverables in this folder were fully rewritten; stale prior content was replaced. Findings were re-checked against current source and only those still reproducing are listed as open.

## Evidence legend

- `[source-verified]` — direct read of the cited symbol in current `src/` at commit `b170effb`.
- `[runtime-probed]` — pure-function probe run with `node --experimental-strip-types` against current `src/` (no live model provider, no state/artifact writes).
- `[committed-artifact]` — declared lens present in `docs/reference/scripted-year-baseline.json` (read only; not modified).

No live model provider was invoked. No source, test, config, `lat.md`, prompt, or golden/reference artifact was modified during this re-run.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| Stage 1 — Orientation | Partial | Fly band is visible; lameness/footbath pressure is not (F4). |
| Stage 2 — Fly pressure | Broken | Footbath opts into the full programme (F1); unmanaged strike is sheep-only (F2). |
| Stage 3 — Lameness pressure | Partial | Wet-month footbath upkeep is live, but hygiene does not feed it (F3). |
| Stage 4 — Shearing | Works | Shear relief is live and delivers heat/fly recovery. |
| Stage 5 — Hygiene | Partial | Hygiene is a paid mutation but only feeds disease, not lameness or kills (F3). |
| Stage 6 — Condition | Works | Managed and unmanaged herds diverge in body condition. |
| Stage 7 — Profit | Works-with-caveat | Husbandry is consequential, but F1 can invert the value of a footbath action. |

## Design docs consulted

`lat.md/livestock-systems.md#Welfare and husbandry`:37, `#Species-specific husbandry`:85, `#Predation and barn hygiene`:105; `lat.md/environmental-systems.md#Worker safety`:31; `lat.md/nutrient-herd-detail.md#Body condition and hazards`:47; `lat.md/weather.md#Daily weather`:7; `lat.md/tool-domains.md#Schema fallbacks`:47, `lat.md/tool-catalog.md#Field and animals`:17; `README.md`.

## File index

- `stage-1-orientation.md` — Stage 1 — Orientation.
- `stage-2-fly-pressure.md` — Stage 2 — Fly pressure.
- `stage-3-lameness-pressure.md` — Stage 3 — Lameness pressure.
- `stage-4-shearing.md` — Stage 4 — Shearing.
- `stage-5-hygiene.md` — Stage 5 — Hygiene.
- `stage-6-condition.md` — Stage 6 — Condition.
- `stage-7-profit.md` — Stage 7 — Profit.
- `findings-and-fixes.md` — severity-ranked findings, exact file/symbol fixes, and re-verified resolved items.

# Combustion risk

**Docs:** `lat.md/weather.md#Daily weather`, `lat.md/crops.md#Forage enterprise`. **Source:** `engine/forage.ts#WET_BALING_SEVERE_MOISTURE_PCT:128`, `engine/forage.ts#FORAGE_COMBUSTION_MAX_LOSS_SHARE:125`, `engine/forage.ts#baleForage:651`, `engine/forage.ts#advanceForageNight:481-543`. Evidence `S`,`R`.

## Intended behaviour

An over-moisture bale must risk a one-night combustion loss, not merely carry a quality note.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Bale above severe moisture | `WET_BALING_COMBUSTION_RISK` refusal (`forage.ts:665-667`); severe threshold = 22% from the catalog `R` | guarded |
| Wet but below severe | Persisted `combustionRiskPct` carries a nightly draw on an isolated RNG stream (`forage.ts:477-489`) `S` | guarded |
| Combustion hit | Removes at most 20% in one night, consumes inventory and posts a balanced `losses`/`inventory` loss with a deduplicated `FORAGE_COMBUSTION` notice (`forage.ts:493-540`) `S` | guarded |
| Remedy reachability | Notice prose names `manage_forage`/`sell_forage`, but no structured `enablingTool` is attached (`forage.ts:528-540`; `noticeEnablingTool` map has no forage codes) — **F-2 (Medium)** | gap |

## Verdict

**HELD** on the combustion physics; **one Medium finding F-2** on enabling-tool metadata.

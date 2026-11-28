# Verification log — contractor-only capacity guard

All entries were produced in this re-audit against the current tree; no earlier-pass runtime result is reused.

| Check | Method | Result | Evidence |
|---|---|---|---|
| `isKnownToolCode('WINDOW_OVERLAP')` | `bun -e` import of `tool-codes.ts` | `false` → overlap rejection becomes `HARNESS_ERROR` at dispatcher | runtime-probed |
| `isKnownToolCode('ENABLING_TOOL_REQUIRED')` | source read | registered (`tool-codes.ts:288,701`) | source-verified |
| Cancellation constants 0.25 / 0.25 | source read | both published constants agree | source-verified |
| `bookedCrewDaysForWeek` multi-week spread | source read + commit `d65e9624` diff | crew-days spread across `firstWeek..lastWeek` | source-verified |
| Overlap rejection `WINDOW_OVERLAP` | source read | present at `machinery.ts:2273–2285` | source-verified |
| `get_contractor_rate` ignores context | source read | raw `contractorWeekQuote` at `markets.ts:253` | source-verified |
| `get_action_capacity` no contractor field | source read | data block at `scheduler.ts:177–250` | source-verified |
| Night booking settlement wired | source read | `labor-system.ts:702` | source-verified |
| `plant_field` consumes booking id | source read | `registry-work-order-planting.ts:1519` | source-verified |
| Reference seeds unprofitable | checked-in JSON | seeds 1–3 `profitable:false` | committed-artifact |

Provider-free: no live model provider invoked. Scope guardrails honoured: no source, test, config, `lat.md`, prompt or golden/reference artifact modified.

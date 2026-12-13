# Stage 1 - Orientation

Read-only grounding tools for the co-op / hedging persona. All rows are **source-verified** by reading the registry entry and its handler; none was executed (runtime not re-probed).

Audit header: ruleset `realism_v1`, canonical standard opening, 365-day horizon, fixed seed 1 designated, no run executed.

## Evidence matrix

| Tool / action | Registration | Availability | Handler behaviour | Evidence | Verdict |
| --- | --- | --- | --- | --- | --- |
| `get_coop_equity` | `src/farmbench/tools/registry/finance.ts:1962` (order 36, `finance`, phase `*`) | no `available` gate - always advertised | Reads `extendedSystems.coop.equityCents`, values it with `coopEquityValueCents` (15% haircut), reports `shares`, departure cooldown from `coopDaysSinceDeparture`; caller `equityCents`/`haircutPct` echoed in `ignoredArgs` | `src/farmbench/engine/coop.ts#coopEquityFromState`, `#coopDaysSinceDeparture` | Functional read; caller cannot set value |
| `get_reputation` | `src/farmbench/tools/registry/community.ts:417` (order 83, `community`, phase `*`) | always advertised | Returns per-counterparty reputation graph; neighbour ids resolve to community standing and the real `communityTermsMultiplier`; other ids return the counterparty record plus band | `src/farmbench/tools/registry/community.ts#communityToolEntries` | Functional read |
| `get_shared_market` | `src/farmbench/tools/registry/foundation.ts:213` (order 136, `competitors`) | always advertised | Reports shared competitor market, labour, contractor and elevator arena; `service` selects the contractor block | `#foundationToolEntries` | Functional read |
| `manage_markets action=calendar` | `src/farmbench/tools/registry/market-rhythm.ts:48` (order 114, `markets`, phase `M/A/E`) | always advertised | Returns `MARKET_REPORTS` and market-rhythm alert ids | `#marketRhythmToolEntries` | Functional read |
| `manage_markets action=bid` | same entry | same | Requires `crop`/`cropId` or `lotId`; unknown crop returns `UNKNOWN_CROP` listing available crops; flower/bunch crops blocked by `bushelOnlyCropBlock` | `#marketRhythmToolEntries` | Functional read with specific rejections |
| `get_options` | `src/farmbench/tools/registry/advanced-systems.ts:196` (order 111, `options`, phase `*`, `readOnly`) | always advertised | Per position: engine mark, intrinsic, time-based mark, catalog premium, maintenance pct, maintenance required and `marginCallCents` for open shorts; `markSource` distinguishes live vs persisted nightly mark | `#optionsToolEntries`; `src/farmbench/engine/options.ts#optionIntrinsicValueCents` | Functional read; matches Night margin rate |
| `get_negotiation_status` | `src/farmbench/tools/registry/advanced-systems.ts:169` (order 109, `negotiation`, phase `*`, `readOnly`) | always advertised | Projects sessions through `publicNegotiationSessions` (reservation price omitted), adds contract fee bands and last-negotiation date | `src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions` | Functional read; hidden state stays hidden |
| `get_profit_levers` | `src/farmbench/tools/registry/profit-levers.ts:21` | always advertised | Read-only lever list with prerequisite tools, optional `focus` narrowing | `#profitLeversToolEntries` | Functional read |

## Observations

- All seven reads are phase `'*'` or `M/A/E`, so the persona can orient before acting in any relevant window (source-verified).
- `get_coop_equity` and `get_options` derive values from engine state rather than caller labels, so orientation cannot be used to forge equity or option value (source-verified).
- No orientation tool mutates state; each handler returns the input `state` unchanged on every path inspected (source-verified).

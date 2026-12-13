# Stage 1 - Identity and published profile

Verdict: **Fully functional** (source-verified).

## Claim under test

`PUBLISHED_ADVICE_SOURCES` loads `extension_bulletin` (Extension bulletin, accuracy 0.78,
bias 0.02, 3-day lag, 0.25 owner-hours, 0 cents), `adviceSource` resolves it, and `get_advice`
publishes its id, kind, accuracy, bias, lag and owner hours from state.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Exactly one `extension_bulletin` row | `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` (54-135; entry 65-74) | source-verified |
| Profile 0.78 / 0.02 / 3 days / 0.25 h / 0c | same entry: `accuracy: 0.78` (68), `bias: 0.02` (69), `costCents: 0` (70), `lagDays: 3` (71), `ownerHours: 0.25` (72), `sellsRecommendation: false` (73) | source-verified |
| Kind is `extension` | entry line 67; union member line 16 | source-verified |
| Lookup resolves by id and rejects unknown ids | `info-network.ts#adviceSource` (138-146) | source-verified |
| Tool publishes the terms | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` 361-377 (`id`, `kind`, `accuracy`, `bias`, `costCents`, `lagDays`, `ownerHours`, `conflictOfInterest`); repeated at 729-772 | source-verified |
| Single registration, provider-visible, no placeholder | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (import 55, spread 144); duplicate names throw (838-846); `providerVisibleTools` excludes only placeholders | source-verified |
| Phase/domain | tool entry 238-240: `domain: 'observe'`, `phase: '*'` | source-verified |

## Trace

- Public tool/action: `get_advice` (`info-advice.ts`, order 54).
- Schema: closed hand-written `inputSchema` (246-270).
- Availability: no predicate/prerequisite; offered in every phase by `availableToolsForState`.
- Handler: `invoke` (273-802).
- Ledger/NAV: no cash movement for this source.

## Notes

The extension source is the accurate-but-slow free source: same 0.25 h owner cost as neighbour
coffee, but 0.78 accuracy and a 3-day lag. The profile matches the prompt exactly.

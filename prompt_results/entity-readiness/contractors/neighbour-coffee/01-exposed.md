# Gate — Exposed

Evidence class: **source-verified**. No runtime probe.

## Result

**Pass.** Exactly one registry entry for `get_advice` with a closed schema that
admits the handler's actions, arguments and aliases, no placeholder/shadow
registration, and a provider-visible profile.

| Check | Result | Evidence |
|---|---|---|
| Single registration | pass | `infoAdviceToolEntries` included once in `orderedTools`; `TOOL_BY_NAME` throws on duplicates |
| Correct phase/domain | pass | `phase: '*'`, `domain: 'observe'`, `action: 'get_advice'`, `readOnly: false` |
| Provider-visible | pass | `providerVisibleTools`/`exportToolSchemas` admit it; `INFORMATION_DOMAIN_TOOL_NAMES` forces it into the prompt |
| Schema admits handler actions | pass | closed schema with `source/sourceId/source_id`, `topic`, `crop_id`, `adviceReadId/read_id`, `signalRef`; `aliasExpandedSchema` adds snake/camel aliases |
| No shadow/placeholder | pass | no `placeholder: true`, no duplicate alias entry |
| Profile published | pass | `PUBLISHED_ADVICE_SOURCES` has one `neighbour_coffee`; `get_advice` emits the profile |

See [01-identity-and-published-profile.md](01-identity-and-published-profile.md)
for the full trace.


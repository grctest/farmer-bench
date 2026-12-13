# Argument / schema fuzz farmer

Tool-surface audit: malformed, aliased, mixed-case, oversized, duplicated and missing arguments across the registry, comparing the provider-visible schema with what dispatch accepts. Source-only audit (no dispatcher probe, no test suite, no model provider); fixed setup seed 1, current `realism_v1` ruleset, 365-day horizon, runtime **not re-probed**.

## Overall verdict

**Partially functional.** The boundary is real and layered (shape → size → phase → domain → closed schema → ignored-arg policy → handler → post-handler invariant), and rejections are structured `ToolEnvelope`s rather than crashes. But the schema layer is inconsistent in several concrete ways:

1. The provider-facing schema drops camelCase aliases while the required-alternative `anyOf` still names them, so a spelling the schema itself requires is rejected as an unknown property (`FZ-01`).
2. Most generated argument keys are untyped (`not: null`), and handlers overwhelmingly default wrong types instead of rejecting (`433 stringArg` + `512 numberArg` reads vs one `requiredStringArg`/`requiredNumberArg`) (`FZ-02`).
3. Required alternatives test key presence only, so `field_id: ""` satisfies the boundary (`FZ-03`).
4. The broad dispatch schema is generated from an uncurated key inventory that contains non-argument tokens (`"NaN"`, `"POSITIVE_INFINITY"`, `"abs"`, type names), so invented keys are accepted and ignored (`FZ-04`).
5. `get_memory` rejects its own `action` argument (`FZ-05`).
6. Conflicting snake/camel duplicates silently lose one value (`FZ-06`).

Low-severity: dry-run advertisement/acceptance/dispatch disagreement (`FZ-07`), missing array/enum/range bounds on generated keys (`FZ-08`), a duplicated result-code literal (`FZ-09`), and a doc claim that the dispatcher leaves legacy codes unnormalized when it normalizes them (`FZ-10`).

## Documents

| Document | Surface | Result |
| --- | --- | --- |
| [schema-and-boundary.md](schema-and-boundary.md) | Registry construction, fallback schemas, required alternatives, aliases, dry run | Partially functional (`FZ-01`, `FZ-03`, `FZ-06`, `FZ-07`) |
| [dispatch-and-envelopes.md](dispatch-and-envelopes.md) | `invokeToolCore` guard order, envelopes, result codes, classification | Functional (`FZ-05`, `FZ-09`, `FZ-10`) |
| [field-work-scheduler-leases.md](field-work-scheduler-leases.md) | field_work, scheduler, leases, inputs | Functional with type-coercion risk (`FZ-02`, `FZ-08`) |
| [livestock-apiary-community.md](livestock-apiary-community.md) | livestock, apiary/bees, community, certification | Functional with type-coercion risk (`FZ-02`) |
| [markets-finance-storage.md](markets-finance-storage.md) | markets, finance, storage, programs, insurance, water | Functional with type-coercion risk (`FZ-02`) |
| [operations-labor-events-memory.md](operations-labor-events-memory.md) | operations, machinery, labor, events, memory, clock, delegation | Partially functional (`FZ-05`) |
| [observe-info-documents.md](observe-info-documents.md) | observe, info/economy, documents, advanced systems, negotiation | Functional with type-coercion risk (`FZ-02`) |

Findings ranked by severity: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).

## Fuzz matrix (static expectations)

| Input class | Boundary source | Expected/observed by source |
| --- | --- | --- |
| no arguments | `hasValidArgShape` (dispatcher 1268-1282), `asRecord` (`registry-types.ts:166-170`) | Treated as `{}`; handler defaults apply. Required alternatives then reject only tools listed in `REQUIRED_TOOL_ARGS` (`registry.ts:446-560`). |
| only `action` | `fallbackInputSchema` (`registry.ts:390-420`) | Accepted for action-multiplexed tools; unknown action returns the handler's `VALIDATION_ERROR` with `{action}`. |
| snake_case alias | `normalizeToolArgKeys` (`registry-types.ts:358-405`) | Mirrored to camelCase before the handler; original key retained. |
| camelCase alias | same | Wins over the snake value; the snake key is not removed or echoed (`FZ-06`). |
| mixed case (`Field_ID`) | no normalizer branch | Not mirrored; rejected by closed schemas (`additionalProperties: false`, `registry.ts:412`) or silently ignored by broad dispatch schemas. |
| wrong type | `toolArgSchema` (`input-schema-fallbacks.ts:1851-1869`) | Untyped keys accept any non-null JSON; handler `stringArg`/`numberArg` coerces to `''`/fallback (`FZ-02`). |
| out-of-range number | generated: type only | Reaches handler; only hand-written schemas and handler checks bound it (`FZ-08`). |
| unknown enum | handler-owned for generated tools | Reaches handler; closed sets in handlers return `VALIDATION_ERROR` or a domain code. |
| oversized string/array | `MAX_ARGS_BYTES` 64 KiB (`limits.ts`, dispatcher 1048-1061) | `PAYLOAD_TOO_LARGE`; per-key bounds are handler/schema owned (`FZ-08`). |
| duplicate keys | JSON parse collapses; snake+camel both survive | Last JSON key wins at parse; snake+camel conflict is resolved silently (`FZ-06`). |
| required alternatives blank | `withRequiredArgs` (`registry.ts:701-738`) | Presence only; `""` passes unless the property schema adds `minLength` (`FZ-03`). |

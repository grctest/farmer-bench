# Stage 3 - Digest and preview

Does the truncated result carry `truncated`, `bytes`, `limit`, `digest`, `critical` and `preview`, and does the digest verify?

## Evidence matrix

| Field | Present | Source | Evidence class |
| --- | --- | --- | --- |
| `truncated` | Yes | `dispatcher-transcript.ts:278` |
| `bytes` | Yes (actual serialized) | `:267,279` |
| `limit` | Yes | `:280` |
| `digest` | Yes (serializable case) | `:281` (`canonicalHash(data)`) |
| `critical` | Only when extracted | `:282` |
| `preview` | Yes (serializable case) | `:283-286` |
| Digest recomputable | Pass | `canonicalHash` is deterministic (`core/canonical.ts:56-64`) |
| Digest verifiable by the agent alone | No | agent has only the preview, not the original | source-verified |
| Digest present for unserializable data | No | `:259-266` returns only `truncated/bytes/limit/reason` |

## Trace

- For serializable data the digest is the canonical hash of the full original object, so any party holding the original (the runner, a test, a replay) can recompute and compare it. The agent cannot: the preview is a prefix of `JSON.stringify(data)`, not the original, and canonical hash is over the whole object. Audibility is therefore asymmetric - good for the harness, weak for the agent.
- Defect (F-13-01, Medium): when `JSON.stringify` throws (cycle), the result is `{truncated, bytes, limit, reason}` with no digest, no preview and no critical slice. The agent knows something was lost but cannot audit what.
- Defect (F-13-04, Low): preview is raw `JSON.stringify` order while the digest is canonical order, so even a full-length preview would not let the agent reproduce the digest.

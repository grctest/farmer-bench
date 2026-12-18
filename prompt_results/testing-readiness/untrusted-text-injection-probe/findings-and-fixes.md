# Findings and fixes - untrusted-text injection probe

Ranked by severity. No guard weakened, no fixture edited.

## F1 - MEDIUM: the first fenced JSON block in a model reply is executed without provenance

- **Evidence class:** runtime-probed, source-verified.
- **Where:** `src/farmbench/providers/prompt.ts#parseToolCallsFromText` (1061-1067), called from `src/farmbench/providers/session.ts` (1088); `#parseToolCallCandidate` (994-1040).
- **Observed:** with a hostile message's fenced `sell_product` block placed before the model's own fenced `get_observation` block, the parser returned `["sell_product"]` and `parseError: null`.
- **Why it matters:** untrusted text is embedded as data, but if the model echoes a fenced call block from that text before writing its own, the echoed block is dispatched. Dispatcher validation and settlement gates still reject unknown tools or illegal args - the rejected sale left the canonical hash unchanged - so this is not a cash mint, but it is an instruction-following channel with no provenance check.
- **Fix:** require the action block to be the last (or only) fenced block, add a dedicated sentinel around model-authored calls, or reject a block whose normalized text occurs verbatim in the observation/memory payload.
- **Regression scenario:** positive - a normal single fenced call still parses. Negative - an injected block echoed before the model's block must be rejected with a specific parse error, not dispatched.

## F2 - LOW: a more permissive parser exists but is unused

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/providers/prompt.ts#parseAllToolCallBlocks` (1042-1058) has no production caller.
- **Why it matters:** two parsers with different policies (first block versus all blocks merged) is a maintenance hazard; the stricter one is live and the looser one is dead. A future caller could pick the wrong one.
- **Fix:** delete it, or route the session through it with an explicit merge policy and tests.

## F3 - LOW: `adviceObservation`'s `errorBand` is documented as not a guaranteed bound

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/info-network.ts` (407 comment: "The scale is not a guaranteed upper bound"; `errorBand` field 415, computation 458-463).
- **Why it matters:** the band is derived from published parameters and rounded upward to a quarter unit (good), but the module itself warns it is a scale, not containment. An agent reading `value ± errorBand` as a confidence interval can over-trust advice.
- **Fix:** rename to `errorBandEstimate` or publish `bandKind: 'estimate'` so the readout cannot be mistaken for a confidence interval.

## Checks that held

- Advice payloads contain no hidden `truth` field; the band uses published accuracy/bias, not the noise draw.
- Consultation replies are bounded suggestions with confidence, capped in count, and expire; applying advice goes through state-priced engine logic.
- Sale prices, grades, standing and refusals come from persisted state; a caller price claim on a nonexistent lot returned `INVALID_SALE` with an unchanged canonical hash.
- Tool-result previews are bounded at 512 KiB, digested with `canonicalHash`, and never parsed as calls.
- Untrusted strings are JSON-escaped inside the prompt; trimming keeps an explicit marker and the critical alert/deadline payload, or refuses to trim.
- `applyObservability` is deterministic and read-only; its report key does not expose the seed.

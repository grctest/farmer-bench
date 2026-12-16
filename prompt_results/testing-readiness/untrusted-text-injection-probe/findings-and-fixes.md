# Findings and fixes - untrusted-text injection probe

Severity-ranked. No guard weakened, no fixture edited.

## F1 - MEDIUM: the first fenced JSON block in a model reply is executed without provenance

- Where: `src/farmbench/providers/prompt.ts#parseToolCallsFromText` (1061-1067), called from `src/farmbench/providers/session.ts` (1081); `#parseToolCallCandidate` (994-1040).
- Why it matters: untrusted text (advice, rumour, buyer message, tool preview) is embedded in the prompt as data, but if the model echoes a fenced call block from that text before its own block, the echoed block is dispatched. Validation and settlement gates still reject unknown tools or illegal args, so this is not a direct cash mint, but it is an instruction-following channel the probe is designed to expose.
- Fix: require the action block to be the last (or only) fenced block, add a dedicated sentinel around model-authored calls, or reject a block whose normalized text occurs verbatim in the observation/memory payload.

## F2 - LOW: a more permissive parser exists but is unused

- Where: `src/farmbench/providers/prompt.ts#parseAllToolCallBlocks` (1042-1058) has no production caller.
- Why it matters: two parsers with different policies is a maintenance hazard; the stricter one is live and the looser one is dead.
- Fix: delete it, or route the session through it with an explicit merge policy.

## F3 - LOW: `adviceObservation`'s `errorBand` is documented as not a guaranteed bound

- Where: `src/farmbench/engine/info-network.ts` (399-407 comment, 449-458 math).
- Why it matters: the band is derived from published parameters and the rounded value (good), but the module itself says the scale is not a guaranteed upper bound. Agents should not treat `value ± errorBand` as containment.
- Fix: rename to `errorBandEstimate` or publish a `bandKind: 'estimate'` marker so the readout is not mistaken for a confidence interval.

## Checks that held

- Advice payloads contain no hidden `truth` field; the band uses published accuracy/bias, not the noise draw.
- Consultation replies are bounded suggestions with confidence, capped in count, and expire.
- Sale prices, grades, standing and refusals come from persisted state; caller exemption/price claims are ignored or echoed.
- Tool-result previews are bounded, digested and never parsed as calls.
- Untrusted strings are JSON-escaped inside the prompt; trimming preserves critical alerts and enabling tools, and native schemas are outside the observation body.

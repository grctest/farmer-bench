# Step 4 — Keep behavior

**Source-verified**: none of the references found are executable conditions except the gate exclusion list. No tool result, `ToolEnvelope` message, or simulation value currently contains an audit folder path.

- `FLOWER_SALES_LENSES` ids are data used by the counterfactual harness; the comment names the origin folder but the ids themselves are stable. Rewording the comment cannot change a hash.
- `scripts/check-file-length.ts` only decides which tracked files are counted; changing its exclusion root changes gate coverage, not runtime behavior.

## User-facing messages

No user-facing string in `src/farmbench/**` was found to contain `prompts/`, `agent-readiness/`, `testing-readiness/`, or `prompt_results`. Therefore no message rewrites are required to preserve codes or control flow. If a future message is found to embed an audit path, replace it with system-level wording (e.g. "counterfactual scenario lens") while keeping the same `ToolResultCode` and branch structure.

## Guardrail confirmation

The proposed changes do not remove or rewrite working simulation code, do not alter any prompt folder or existing audit output, and do not touch `plans/`, `deferred/`, or generated instruction files. The only behavioral effect is that the file-length gate stops misclassifying `prompt_results/**` artifacts as source — an intended correction.

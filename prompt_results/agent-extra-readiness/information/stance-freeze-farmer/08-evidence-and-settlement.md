# Stage 8 — Evidence and settlement

**Question:** does the named probe show the stance changing fairness evidence only, never tool payloads or settlement?

## What works

- In source, stance is prompt-only and V1 now has a place for the measured verdict. **[source-verified]**

## What is broken / missing

- No runtime probe was executed (bun unavailable, no provider authorization), and the evidence producer is missing (F1) while the named harness cannot vary the label alone (F2). Verdict: settlement frozen, separability evidence not produced. **[source-verified]**

## How to fix

- Implement the Stage 3 fix (stance sweep via `runProviderDay` with a scripted adapter) and the Stage 4 fix (feed the report into evidence), then commit the resulting fairness bundle as a `[committed-artifact]`.

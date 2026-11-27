# Stage 7 — Publication attempt

**Verdict: PARTIAL.** Incomplete evidence would be rejected by the gate, but the only attempt surface is the CLI dry run; no tool exists for an agent.

**Doc intent.** Prompt: "try to publish the incomplete evidence through the public tool surface; is it withheld?"

**Source-verified.** `evaluatePublicationGate` (`src/farmbench/validity/publish-gate.ts:26-65`) reads an `--evidence` JSON file, builds evidence, constructs production verifiers, calls `validityReleaseReport` and sets `allowed = report.publishable && verifiersSatisfied` (`:47-49`). The CLI (`cli.ts:213-241`) refuses publish with exit code 2 when `!allowed`; on success it emits no artifact (`emitted:false`). The tool registry has no `publish` entry; `input-schema-fallbacks.json` has no `publish` key.

**Runtime-probed.** Gate-level denial was probed (F-02-06); no CLI invocation (bun absent).

**Agent impact.** The withholding policy is correct; the agent cannot exercise or observe it through tools.

**Fix.** Add `get_publication_status` / guarded `publish` tool (F-02-04).

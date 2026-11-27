# Stage 7 — Publication attempt

**Verdict: PARTIAL.** Publication is genuinely blocked when a verifier is absent, but the only attempt surface is the CLI — there is no public tool for an agent to call.

**Doc intent.** Prompt: "try to publish with a missing verifier through the public tool surface; is the artifact withheld?"

**Source-verified.** CLI entry `src/farmbench/cli.ts:213-241`: for `validity`/`publish` it calls `evaluatePublicationGate(args.slice(1), environment)`; if `!decision.allowed` it writes `${publishing ? 'publish refused' : 'validity blocked'}: ${decision.reason}` to stderr, outputs the JSON decision, and returns exit code 2 for publish (1 for validity). On success it writes `{...decision, emitted:false, note:'publication approved; no artifact emitted by this dry-run CLI'}` — the CLI is a **dry run that emits nothing** even when allowed (`cli.ts:227-235`; `scripts/release.ts:147` similarly writes `dist/release.json` as a dry run). `tools/registry.ts` has no publish tool; `input-schema-fallbacks.json` keys include `get_observation` but not `publish`.

**Runtime-probed.** The gate decision was probed directly (`validityReleaseReport`), not through the CLI; no `bun run farmbench publish` was run.

**Agent impact.** The artifact is withheld by the gate when appropriate, but the agent can neither attempt nor observe publication through tools, and even the CLI never emits an artifact.

**Fix.** Add `get_publication_status` (and optionally an operator-authorized `publish` tool) to the registry; clarify in docs that publication is a dry-run decision, not an artifact emission.

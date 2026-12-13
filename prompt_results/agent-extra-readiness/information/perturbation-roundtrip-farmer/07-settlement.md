# Stage 7 — Settlement

Do cash, NAV and outcomes match across all perturbation profiles?

**Yes for identical canonical actions.** Perturbation is not read by any engine system,
handler or scoring path:

- It is absent from `ToolInvocationContext` (`tools/registry-types.ts:45-54`) and from
  `ToolSession` (`runner/dispatcher.ts`).
- `scoreFarmRun` and the NAV helpers take state; they never import `runner/perturbation.ts`
  (source scan of `engine/` for perturbation shows only run-config provenance fields).
- In the season provider path the profile is passed only to `ProviderDayOptions`
  (`season/attempt.ts:360-362`) and result provenance (`season/attempt.ts:326-364`);
  `createRun` there receives seed and difficulty only (`season/attempt.ts:415-420`).

The only state-level trace is the run-config provenance field when a caller explicitly
passes `perturbationProfile` to `createRun` (`engine/facade.ts:163-165`); the CLI scripted
path stores provenance out of band instead (`runner/run-provenance.ts:137-154`). Even when
present, it changes the provenance hash, not cash or NAV.

## Economic result

No cash/NAV claim is made for this lens. With a model in the loop, a renamed interface can
change the agent's actions (that is what the experiment measures), so outcomes may
legitimately differ across profiles; the freeze guarantee is that the *rules and
settlement* do not depend on the profile. **Runtime not re-probed**; no season was run.

## Evidence gap

No in-repo test compares settlement across profiles. The only cross-profile comparison
surface is the unimplemented V12 hook (06-verifier.md).

# Stage 3 — Notice window

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/information-programs.md#Insurance`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` with a forged reported day 31+ days after loss; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Source derives `claimNoticeMet(lossDay, reportedDay, CLAIM_NOTICE_DAYS)` from the engine clock (`engine/non-crop-insurance.ts:103-115`; `tools/registry/insurance.ts:1088`) and the tool reports the caller day as reported rather than authoritative.
- Source symbols inspected: `engine/non-crop-insurance.ts#CLAIM_NOTICE_DAYS` (`:100`), `#claimNoticeMet` (`:103`); `tools/registry/insurance.ts:1045,1088`; scope-adjacent crop-policy attestation at `engine/insurance-engine.ts:125,745` (F-02).

A caller attestation cannot waive the 30-day deadline on the non-crop path.

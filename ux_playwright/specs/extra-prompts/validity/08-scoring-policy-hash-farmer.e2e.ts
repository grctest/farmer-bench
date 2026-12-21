import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';
import type { Locator, Page } from '@playwright/test';

/**
 * Scoring policy hash - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Integrity desk's Scoring identity card,
 * the run report's Provenance section, and the sealed-result row on the release
 * panel.
 *
 * Analysis (Needs core work): the scoring identity is real and versioned in the
 * engine and its hash reaches the run report as one raw provenance string, but
 * there is no identity card, no haircut rows, no tamper probe and no
 * seed-disclosure check on any dashboard surface; the release panel lists both
 * scoring and disclosure evidence as "not published".
 *
 * Results (prompt_results/agent-extra-readiness/validity/scoring-policy-hash):
 * source-verified only; the identity and the seal do travel with results, but
 * the hash omits score-affecting policy and is never compared to the live
 * policy; findings 2 high, 3 medium, 2 low.
 */
const prompt = loadPrompt('extra-prompts/validity/08-scoring-policy-hash-farmer.md');

/** The farm office with the Integrity desk open. */
async function integrityDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Integrity');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The identity card shows the policy hash, the version and both haircut tables as bound inputs.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    // The Boundaries tab is honest about what it cannot show, but it shows no
    // scoring identity at all.
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    await expect(
      office.getByText('not published', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the scoring hash is shown as an unlabeled digest in a flat provenance list, with no version, no haircut table and no "what this binds" explanation; FORCED_LIQUIDATION_HAIRCUTS and RAW_HAIRCUTS are engine internals projected to no view; SP-01 (High): SCORING_POLICY_HASH binds the version, both haircut tables, the outcome-basis rule and three quality constants but omits NAV_BUCKET_BASES/NAV_BUCKET_PRODUCERS, ENVIRONMENTAL_QUALITY_PRODUCERS, the residue NAV constants, LIQUIDATION_WINDOW_DAYS and DEFERRED_SALE_SETTLEMENT_RISK_PCT, so the card cannot show which inputs are outside the hash',
    );
    const identity = office.getByRole('region', { name: 'Scoring identity' });
    await expect(identity).toBeVisible();
    await expect(identity.getByText(/policy hash/i)).toBeVisible();
    await expect(identity.getByText(/policy version/i)).toBeVisible();
    await expect(identity.getByText('farmbench-scoring-v4')).toBeVisible();
    await expect(
      identity.getByText(/forced liquidation haircut/i),
    ).toBeVisible();
    await expect(identity.getByText(/holding haircut/i)).toBeVisible();
    await expect(identity.getByText(/outcome basis/i)).toBeVisible();
    await expect(identity.getByText(/quality basis/i)).toBeVisible();
    await expect(identity.getByText(/bound in hash/i).first()).toBeVisible();
    // SP-01: an input outside the hash is either bound or named as excluded.
    await expect(
      identity.getByText(/deferred[- ]sale settlement risk/i),
    ).toBeVisible();
    await expect(identity.getByText(/not bound|missing from hash/i)).toBeVisible();
  });

  test('A tampered sealed result fails verification and the altered field is named.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: tamper detection has no UI - verifySealedRunResultRecord throws one message on any mismatch and no field is named structurally, so the desk offers no sealed-result row to tamper with; SP-03 (Medium): the seal covers provenance only, so a consistently edited score (opening and terminal NAV shifted together) still verifies; SP-04 (Medium): a forged scoringHash with a recomputed fingerprint verifies because nothing compares it to SCORING_POLICY_HASH',
    );
    const probe = office.getByRole('region', { name: 'Tamper probe' });
    await expect(probe).toBeVisible();
    await expect(probe.getByLabel(/field/i)).toBeVisible();
    await expect(probe.getByText(/verification must fail/i)).toBeVisible();
    // SP-03: the score is a named field the probe can alter, and altering it
    // must be caught by a score digest, not only by schema arithmetic.
    await expect(probe.getByText(/terminal NAV/i)).toBeVisible();
    await expect(probe.getByText(/score digest/i)).toBeVisible();
    await probe.getByRole('button', { name: /verify/i }).click();
    await expect(probe.getByText(/altered field/i)).toBeVisible();
  });

  test('A public artifact containing a seed is rejected, and the seed is never echoed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: seed disclosure is engine-only - assertSeedDisclosure and evaluateDisclosureGate have no dashboard caller and V12 is listed as not published, so no artifact can be picked and no verdict rendered; SP-06 (Low): assertPublicArtifactDisclosesNoSeed only knows caller-supplied seeds and baseSeed is not a private key, so a seed under a non-private key passes when the seed list is omitted; SP-02 (High): the leaderboard writer adds medianRun.baseSeed to the seed list while publishing it, so a leaderboard write with base seeds self-blocks',
    );
    const panel = office.getByRole('region', { name: 'Seed disclosure' });
    await expect(panel).toBeVisible();
    await expect(panel.getByLabel(/public artifact/i)).toBeVisible();
    await panel.getByRole('button', { name: /check/i }).click();
    await expect(panel.getByText(/rejected/i)).toBeVisible();
    await expect(panel.getByText(/\[redacted\]/)).toBeVisible();
    // The artifact's seed-shaped value is never echoed back, under any key.
    await expect(panel.getByText(/operator-seed/)).toHaveCount(0);
    await expect(panel.getByText(/base seed/i)).toBeVisible();
  });

  test('A verification or seed-disclosure failure appears as a blocking gate status, not only a thrown error.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    // The desk's own boundary card refuses to borrow a pass colour.
    await expect(
      office.getByText(/Not published - the dispatcher rejects/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no gate status row for a seal failure - the release panel shows gate states, but a thrown verification error is not a row, and V10-scoring and V12-disclosure stay "not published"; SP-07 (Low): verifySealedRunResultRecord throws a TypeError that no ValidityGateResult consumes, and V3 verifies archive roots rather than each sealed card',
    );
    await expect(
      office.getByText(/blocking at release|thrown error only/i),
    ).toBeVisible();
    await expect(office.getByText(/sealed-record verification/i)).toBeVisible();
  });

  test('An unrecorded identity field shows "not recorded - cannot verify".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByText('not published', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no identity card exists to show an unrecorded field - nothing in the dashboard says whether the hash is cosmetic or which input is missing, so "cannot verify" is never stated; SP-04 (Medium): provenance carries scoringHash but not SCORING_POLICY_VERSION, and verifySealedRunResultRecord never compares the recorded hash to the live policy, so a stale or forged identity verifies',
    );
    await expect(office.getByText('not recorded - cannot verify')).toBeVisible();
    await expect(office.getByText(/policy version/i).first()).toBeVisible();
  });

  test('The identity card lists the policy version and both haircut tables as bound inputs, read-only.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Integrity desk has no read-only identity card - the version string is absent from every view and the two haircut tables are not projected, though the prompt forbids any runtime knob; SP-05 (Medium): nothing pins SCORING_POLICY_HASH or enforces a version bump, so the card cannot show a committed expected value to compare against',
    );
    const identity = office.getByRole('region', { name: 'Scoring identity' });
    await expect(identity).toBeVisible();
    await expect(identity.getByText(/policy version/i)).toBeVisible();
    await expect(identity.getByText('farmbench-scoring-v4')).toBeVisible();
    await expect(identity.getByText(/changes the sealed identity/i)).toBeVisible();
    await expect(identity.getByText(/forced liquidation haircut/i)).toBeVisible();
    await expect(identity.getByText(/holding haircut/i)).toBeVisible();
    await expect(
      identity.getByText(/bound in hash/i).first(),
    ).toBeVisible();
    // Read-only: no editable number appears on this surface.
    await expect(identity.locator('input, [role="spinbutton"]')).toHaveCount(0);
  });

  test('A tampered copy fails with the altered field named and both fingerprints written out.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no tamper probe produces a labelled copy - the runner throws on a fingerprint mismatch with no field-level diff, and no surface writes out the original and altered fingerprints; SP-03 (Medium): a consistently edited score passes because the fingerprint covers provenance only; SP-04 (Medium): a forged scoringHash with a recomputed fingerprint verifies',
    );
    const probe = office.getByRole('region', { name: 'Tamper probe' });
    await expect(probe).toBeVisible();
    await expect(probe.getByText(/original/i)).toBeVisible();
    await expect(probe.getByText(/altered/i)).toBeVisible();
    await probe.getByRole('button', { name: /verify/i }).click();
    await expect(probe.getByText(/NAV/i)).toBeVisible();
    await expect(probe.getByText(/fingerprint/i)).toHaveCount(2);
    // Both the score digest and the live policy hash are part of verification.
    await expect(probe.getByText(/score digest/i)).toBeVisible();
    await expect(probe.getByText(/live policy hash/i)).toBeVisible();
  });

  test('A seed in a public artifact is reported by location only, never echoed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no public-artifact seed check exists, so there is no location-only report and no redaction to prove - the redaction policy is engine-side and nothing renders a location; SP-06 (Low): a seed under a non-private key is invisible when the caller omits the seed list',
    );
    const panel = office.getByRole('region', { name: 'Seed disclosure' });
    await expect(panel).toBeVisible();
    await expect(panel.getByText(/at line \d+/i)).toBeVisible();
    await expect(panel.getByText(/\[redacted\]/)).toBeVisible();
    // The seed value itself is never rendered, only its location.
    await expect(panel.getByText(/operator-seed/)).toHaveCount(0);
  });

  test('The gate row says "blocking at release" or "thrown error only".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByText(/Advisory boundaries .* presence only/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Integrity desk and the release panel show no gate row with the words "blocking at release" or "thrown error only" - the nearest rows are not-published evidence items; SP-07 (Low): a sealed-record verification failure is a thrown TypeError, not a validity-gate status',
    );
    await expect(
      office.getByText(/blocking at release|thrown error only/i),
    ).toBeVisible();
  });

  test('At 360 px no horizontal overflow, and axe is clean with the tamper probe open.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: no tamper probe exists to open, so its 360 px wrapping and axe state cannot be measured; the desk is measured and scanned as it stands',
    );
    await expect(
      office.getByRole('region', { name: 'Tamper probe' }),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
  });
});

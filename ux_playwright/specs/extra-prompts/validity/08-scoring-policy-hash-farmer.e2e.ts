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
      'gap: the scoring hash is shown as an unlabeled digest in a flat provenance list, with no version, no haircut table and no "what this binds" explanation; FORCED_LIQUIDATION_HAIRCUTS and RAW_HAIRCUTS are engine internals projected to no view',
    );
    const identity = office.getByRole('region', { name: 'Scoring identity' });
    await expect(identity).toBeVisible();
    await expect(identity.getByText(/policy hash/i)).toBeVisible();
    await expect(identity.getByText(/policy version/i)).toBeVisible();
    await expect(
      identity.getByText(/forced liquidation haircut/i),
    ).toBeVisible();
    await expect(identity.getByText(/holding haircut/i)).toBeVisible();
    await expect(identity.getByText(/bound in hash/i).first()).toBeVisible();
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
      'gap: tamper detection has no UI - verifySealedRunResultRecord throws one message on any mismatch and no field is named structurally, so the desk offers no sealed-result row to tamper with',
    );
    const probe = office.getByRole('region', { name: 'Tamper probe' });
    await expect(probe).toBeVisible();
    await expect(probe.getByLabel(/field/i)).toBeVisible();
    await expect(probe.getByText(/verification must fail/i)).toBeVisible();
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
      'gap: seed disclosure is engine-only - assertSeedDisclosure and evaluateDisclosureGate have no dashboard caller and V12 is listed as not published, so no artifact can be picked and no verdict rendered',
    );
    const panel = office.getByRole('region', { name: 'Seed disclosure' });
    await expect(panel).toBeVisible();
    await expect(panel.getByLabel(/public artifact/i)).toBeVisible();
    await panel.getByRole('button', { name: /check/i }).click();
    await expect(panel.getByText(/rejected/i)).toBeVisible();
    await expect(panel.getByText(/\[redacted\]/)).toBeVisible();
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
      'gap: there is no gate status row for a seal failure - the release panel shows gate states, but a thrown verification error is not a row, and V10-scoring and V12-disclosure stay "not published"',
    );
    await expect(
      office.getByText(/blocking at release|thrown error only/i),
    ).toBeVisible();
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
      'gap: no identity card exists to show an unrecorded field - nothing in the dashboard says whether the hash is cosmetic or which input is missing, so "cannot verify" is never stated',
    );
    await expect(office.getByText('not recorded - cannot verify')).toBeVisible();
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
      'gap: the Integrity desk has no read-only identity card - the version string is absent from every view and the two haircut tables are not projected, though the prompt forbids any runtime knob',
    );
    const identity = office.getByRole('region', { name: 'Scoring identity' });
    await expect(identity).toBeVisible();
    await expect(identity.getByText(/policy version/i)).toBeVisible();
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
      'gap: no tamper probe produces a labelled copy - the runner throws on a fingerprint mismatch with no field-level diff, and no surface writes out the original and altered fingerprints',
    );
    const probe = office.getByRole('region', { name: 'Tamper probe' });
    await expect(probe).toBeVisible();
    await expect(probe.getByText(/original/i)).toBeVisible();
    await expect(probe.getByText(/altered/i)).toBeVisible();
    await probe.getByRole('button', { name: /verify/i }).click();
    await expect(probe.getByText(/NAV/i)).toBeVisible();
    await expect(probe.getByText(/fingerprint/i)).toHaveCount(2);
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
      'gap: no public-artifact seed check exists, so there is no location-only report and no redaction to prove - the redaction policy is engine-side and nothing renders a location',
    );
    const panel = office.getByRole('region', { name: 'Seed disclosure' });
    await expect(panel).toBeVisible();
    await expect(panel.getByText(/at line \d+/i)).toBeVisible();
    await expect(panel.getByText(/\[redacted\]/)).toBeVisible();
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
      'gap: the Integrity desk and the release panel show no gate row with the words "blocking at release" or "thrown error only" - the nearest rows are not-published evidence items',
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

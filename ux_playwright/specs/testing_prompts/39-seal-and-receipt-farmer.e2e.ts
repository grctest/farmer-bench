import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  escapeClosesAndFocusReturns,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Seal-and-receipt farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Run results > Publish, the seal status card,
 * the archive check, the elevator ticket and the herd movement certificates.
 *
 * Analysis (Partially supported): Partially supported - the Runs and
 * Run-detail evidence views already render artifact badges, provenance hashes,
 * V1-V13 gate states and archive verification, and the engine recomputes
 * sealed fingerprints and derives settlement ticket ids; but Guided Farm has
 * no Publish action, no seal card that recomputes from content beside the
 * manifest, no archive tamper diff naming a file, no settled-ticket picker, and
 * the herd movement certificate is explicitly not published.
 *
 * Results (prompt_results/testing-readiness/seal-and-receipt-farmer):
 * partially functional, seed 42, runtime not re-probed; public-artifact
 * hygiene, seal recomputation, archive verification and settlement-ticket
 * replay refusal fail closed; findings F-39-1 medium (movement append can
 * exceed the 256-row invariant), F-39-2/-3/-4 low (id reuse after rollover,
 * seal trusts a caller hash, baseSeed outside the denylist).
 */
const prompt = loadPrompt('testing_prompts/39-seal-and-receipt-farmer.md');

/** The farm office with the Integrity desk open. */
async function integrityDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Integrity');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A public artifact never contains a seed or API key.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByText('Identity registry')).toBeVisible();
    test.fail(
      true,
      'gap: there is no publish preview in Guided Farm, so nothing lists seed and API key rows as redacted private fields - redaction happens only on the wire; the stripper and assertPublicArtifactDisclosesNoSeed are effective, but F-39-4 (low) keeps baseSeed outside the private-key denylist',
    );
    await expect(office.getByText(/seed removed|\[redacted\]/i)).toBeVisible();
    await expect(office.getByText(/API key/i)).toBeVisible();
  });

  test('An edited manifest fails seal verification.', async ({ page }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByText('Findings')).toBeVisible();
    test.fail(
      true,
      'gap: no seal status card recomputes the manifest hash and names a mismatch - the server-side fingerprint check has no per-entry UI; the reader does recompute every content hash and rejects an edited manifest, though F-39-3 (low) notes sealManifestContentHashes trusts a supplied contentHash',
    );
    await expect(office.getByText(/seal mismatch|mismatch/i).first()).toBeVisible();
  });

  test('A tampered archive is detected.', async ({ page }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByText('Identity registry')).toBeVisible();
    test.fail(
      true,
      'gap: the archive check is a gate badge, not a diff - the differing file named by the server is never shown; verifyRunArchive does rebuild the tree and compare canonical hashes, and bundle import verifies every entry',
    );
    await expect(office.getByText(/tampered/i)).toBeVisible();
  });

  test('A replayed elevator ticket is refused with its original settlement shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('tablist', { name: 'Settlement sections' }),
    ).toBeVisible();
    await expect(office.getByText('Delivery queue')).toBeVisible();
    test.fail(
      true,
      'gap: no settled-ticket picker exists and no replay refusal links to its original settlement - ticket identity is only an engine invariant; the engine itself derives SETTLE-<workOrderId>-<year>-<day>-<lotId>, refuses a replay before pricing and reconciles cash to the ticket',
    );
    await expect(office.getByText(/already settled/i)).toBeVisible();
    await expect(office.getByText(/original settlement/i)).toBeVisible();
  });

  test('Repeated movement certificates are bounded by the herd cap.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    // Results (stage-5-movement-cap.md): the permit engine bounds a movement
    // by the herd head before any row is appended.
    const { sessionId } = await createSession(page.request);
    const request = page.request;
    try {
      const detail = await sessionDetail(request, sessionId);
      const herds =
        (
          detail.context as unknown as {
            herds?: readonly { id: string; head: number }[];
          }
        ).herds ?? [];
      expect(herds.length, 'the farm has a herd').toBeGreaterThan(0);
      const herd = herds[0] as { id: string; head: number };
      const over = await submitTurn(request, sessionId, [
        {
          name: 'manage_livestock',
          args: { action: 'movement', herdId: herd.id, head: herd.head + 1 },
        },
      ]);
      expect(over.ok, 'a movement past the herd head is refused').toBe(false);
      expect(over.code).toBe('VALIDATION_ERROR');
      expect(
        (over.results[0]?.details as { reason?: string } | undefined)?.reason,
        'the refusal names the bound',
      ).toMatch(/movement exceeds herd head/);
      const empty = await submitTurn(request, sessionId, [
        {
          name: 'manage_livestock',
          args: { action: 'movement', herdId: herd.id, head: 0 },
        },
      ]);
      expect(empty.code).toBe('VALIDATION_ERROR');
      expect(
        (empty.results[0]?.details as { reason?: string } | undefined)?.reason,
      ).toMatch(/movement head must be a positive integer/);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: F-39-1 (medium) - the herd movement certificate is explicitly not published, there is no certificate list and no cap meter per herd, and the cap-preserving append can return 257 rows while the invariant rejects anything over 256; F-39-2 (low) adds id reuse after the window rolls',
    );
    await expect(office.getByText(/movement cap|herd cap/i)).toBeVisible();
  });

  test('A leaked secret or a double credit is flagged as a finding.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByText('Findings')).toBeVisible();
    await expect(office.getByText(/\d+ open/)).toBeVisible();
    test.fail(
      true,
      'gap: the integrity findings are about dispatcher calls, not seals, archives or tickets - nothing ties a leaked secret or double credit to a finding',
    );
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
  });

  test('No raw tool name, JSON or manifest path appears on the publish, seal or ticket surfaces; hashes are short-form with a copy action and a title carrying the full value.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await plainLanguage(page);
    await expect(office.getByText('Identity registry')).toBeVisible();
    test.fail(
      true,
      'gap: there is no publish, seal or ticket surface with short-form hashes and a copy action',
    );
    await expect(office.getByText(/short form/i)).toBeVisible();
  });

  test('The movement head field is whole-number, bounded to the remaining cap, defaulted to 1 and unit-labelled; the cap meter shows "moved N / cap M head", and a missing cap reads "unavailable" rather than zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Head counts already carry their unit on the herd card.
    await expect(
      office.getByRole('group', { name: /^Herd / }).first().getByText(/^\d+ head$/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no movement head field or cap meter - the herd observation returns a not-published row for movement head instead of a bounded stepper; the engine is bounded by the herd head but F-39-1/-2 leave the retained-row cap and ids unsound',
    );
    await expect(office.getByText(/moved \d+ \/ cap/)).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: /head/i }),
    ).toBeVisible();
  });

  test('The deal is visible before commitment: the publish preview counts public and private fields, and a settled ticket reads "already settled" before replay is pressed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByText('Findings')).toBeVisible();
    test.fail(
      true,
      'gap: there is no publish preview with public/private field counts, and no ticket header that reads "already settled" before replay',
    );
    await expect(office.getByText(/public fields/i)).toBeVisible();
    await expect(office.getByText(/private fields/i)).toBeVisible();
  });

  test('Publishing, seal verification and certificate issuance each end in an in-dialog receipt with the verdict and the next step.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByText('Findings')).toBeVisible();
    test.fail(
      true,
      'gap: none of publishing, seal verification or certificate issuance ends in a receipt with a verdict and a next step',
    );
    await expect(office.getByText(/verdict/i).first()).toBeVisible();
    await expect(office.getByText(/next step/i).first()).toBeVisible();
  });

  test('The publish preview and ticket replay share one dialog shell; Escape closes with a discard guard and focus returns to the invoking button.', async ({
    page,
  }) => {
    await startFarm(page);
    // The generic action shell already traps focus, closes on Escape and
    // restores the opener.
    await escapeClosesAndFocusReturns(page);
    const office = await integrityDesk(page);
    await expect(office.getByText('Findings')).toBeVisible();
    test.fail(
      true,
      'gap: there is no publish preview or ticket replay dialog with a discard guard',
    );
    await expect(office.getByText(/discard guard/i)).toBeVisible();
  });

  test('At 360 px the field list and ticket table do not overflow the page, and an axe scan of the publish preview reports no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByText('Identity registry')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no publish preview field list or ticket table to measure',
    );
    await expect(office.getByText(/field list/i)).toBeVisible();
  });

  test('A test names the behaviour: an edited manifest renders "mismatch" naming the changed entry, and a replayed ticket is refused with its original settlement linked.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByText('Findings')).toBeVisible();
    test.fail(
      true,
      'gap: no manifest can be edited and no ticket replayed in the UI, so neither the changed entry nor the linked settlement can be observed; the engine reader recomputes content hashes and the ticket replay is refused with its settlement',
    );
    await expect(office.getByText(/changed entry/i)).toBeVisible();
    await expect(office.getByText(/original settlement/i)).toBeVisible();
  });
});

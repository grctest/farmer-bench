import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';

/**
 * Sharded-parity farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the season summary's Night close check
 * badge, the Records Integrity desk, the comparison card and the Season
 * report entry it can be pinned to.
 *
 * Analysis (Not supported): the only player-facing trace of the night-close
 * parity check is one "Sharded parity" row in the season recap, derived from a
 * notice message; there is no comparison card, no reference and parallel
 * fingerprints, no shard note, no verdict stamp, no pin and no finding flow.
 */
const prompt = loadPrompt('extra-prompts/spatial/06-sharded-parity-farmer.md');

/** Open the Integrity desk's evidence drawer, where the probe families live. */
async function openProbes(page: Page): Promise<void> {
  await startFarm(page);
  await openOffice(page, 'Integrity');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('button', { name: /^Try it/ }).click();
  await expect(
    page.getByRole('dialog', { name: /Try it - integrity probes/ }),
  ).toBeVisible();
}

/** The probe drawer, after opening it. */
async function probes(page: Page) {
  await openProbes(page);
  const drawer = page.getByRole('dialog', { name: /Try it - integrity probes/ });
  // The six adversarial probe classes are catalogued before anything runs.
  await expect(drawer.getByText('Dry run')).toBeVisible();
  return drawer;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The check compares two implementations on the same input and shows both fingerprints.', async ({
    page,
  }) => {
    await probes(page);
    test.fail(
      true,
      'gap: no Night close check card exists, so the reference and parallel columns with their fingerprints are never rendered',
    );
    await expect(page.getByText('Reference')).toBeVisible();
    await expect(page.getByText(/Parallel \(\d+ shards?\)/)).toBeVisible();
  });

  test('The verdict is match, differ or insufficient - never a bare timing number.', async ({
    page,
  }) => {
    await probes(page);
    test.fail(
      true,
      'gap: no verdict stamp exists; the integrity probes publish status without a match/differ/insufficient verdict for the night close',
    );
    await expect(page.getByText(/insufficient evidence/i)).toBeVisible();
  });

  test('The single-shard limitation is stated wherever the result appears.', async ({
    page,
  }) => {
    await probes(page);
    test.fail(
      true,
      'gap: no shard count or single-shard limitation is stated anywhere on the parity surface',
    );
    await expect(page.getByText(/ran one shard/i)).toBeVisible();
  });

  test('The card states that the check does not change the farm.', async ({
    page,
  }) => {
    await probes(page);
    test.fail(
      true,
      'gap: the scope note that the comparison does not change the farm is absent, because the comparison card is absent',
    );
    await expect(page.getByText(/does not change your farm/)).toBeVisible();
  });

  test('A difference can be pinned and filed with both values.', async ({
    page,
  }) => {
    await probes(page);
    test.fail(
      true,
      'gap: findings can be acknowledged or reported, but no parity check exists to pin to the season report with both fingerprint values',
    );
    await expect(
      page.getByRole('button', { name: /Pin to season report/ }),
    ).toBeVisible();
  });

  test('No worker-count control is shown or implied.', async ({ page }) => {
    const drawer = await probes(page);
    await expect(
      drawer.getByRole('spinbutton', { name: /workers|shards/i }),
    ).toHaveCount(0);
    await expect(drawer.getByText(/multi-worker/i)).toHaveCount(0);
  });

  test('Fingerprints are readable grouped text (short prefix, full value on demand), and the finding note is bounded and prefilled.', async ({
    page,
  }) => {
    await probes(page);
    test.fail(
      true,
      'gap: no fingerprint row or finding note exists in the integrity probes',
    );
    await expect(page.getByRole('button', { name: /Copy fingerprint/ })).toBeVisible();
  });

  test('The pin preview (verdict, both digests, shard count) is visible before it is written, and the check card itself serves as the receipt.', async ({
    page,
  }) => {
    await probes(page);
    test.fail(
      true,
      'gap: there is no pin action and no check card, so no preview of the verdict, digests and shard count is shown before writing',
    );
    await expect(page.getByText(/Pinned to season report/)).toBeVisible();
  });

  test('No raw run-state code, shard key or tool name appears on the card; the verdict is a word plus an icon.', async ({
    page,
  }) => {
    await probes(page);
    test.fail(
      true,
      'gap: there is no parity card; probe status text and raw codes are rendered without a word-plus-icon verdict',
    );
    await expect(page.getByText(/Night close matches|Night close differs/)).toBeVisible();
  });

  test('At 360 px the columns stack without horizontal overflow, the controls are 44 px, and axe is clean on the check card.', async ({
    page,
  }) => {
    await probes(page);
    test.fail(
      true,
      'gap: the Night close check card is missing, so its two-column layout cannot be measured at 360 px',
    );
    await expect(page.getByRole('region', { name: /Night close check/ })).toBeVisible();
  });

  test('A test names the behaviour: a single-shard result always renders with the shard note, and a timing-only result renders "insufficient evidence".', async ({
    page,
  }) => {
    await probes(page);
    test.fail(
      true,
      'gap: there is no shard note and no timing-only result state in the integrity probes',
    );
    await expect(page.getByText(/not a multi-worker test/i)).toBeVisible();
    await expect(page.getByText(/insufficient evidence/i)).toBeVisible();
  });
});

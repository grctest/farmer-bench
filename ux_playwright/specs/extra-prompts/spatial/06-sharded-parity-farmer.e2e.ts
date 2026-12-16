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
 *
 * Results (prompt_results/agent-extra-readiness/spatial/06-sharded-parity-farmer):
 * PARTIAL; findings 1 high, 2 medium, 3 low - multi-layer sharded parity is
 * mathematically unsafe and untested because gridShardSum strides by layers
 * from each shard start while the harness uses layers: 1 (H1), the aggregate
 * parity entry can mislead with shardCount: 0 (M1), no golden digest pins the
 * reference (M2), verifyNightCloseParity has no live caller (L1), benchNightClose
 * does not exist (L2) and shard keys are loop indices (L3). The audit also
 * corrects the premise: the sharded path reads input.shardCount ?? 1 and the
 * harness exercises 1, 2, 4 and 8 shards.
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
      'gap: no Night close check card exists, so the reference and parallel columns with their fingerprints are never rendered. The engine does compare nightCloseSync and nightCloseShardedInline with hashF32, but H1 (High): the sharded grid kernel strides by layers from each shard start, so multi-layer parity is only correct when shard boundaries are layer-aligned, and the harness input uses layers: 1',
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
      'gap: no verdict stamp exists; the integrity probes publish status without a match/differ/insufficient verdict for the night close. M1 (Medium): the aggregate parity entry spreads the first per-count entry and sets shardCount: 0, so a reader of parity alone sees misleading values',
    );
    await expect(page.getByText(/insufficient evidence/i)).toBeVisible();
  });

  test('The single-shard limitation is stated wherever the result appears.', async ({
    page,
  }) => {
    await probes(page);
    test.fail(
      true,
      'gap: no shard count or single-shard limitation is stated anywhere on the parity surface. The published count must be real, not a fixed label: nightCloseShardedInline reads input.shardCount ?? 1, the harness exercises 1, 2, 4 and 8, and the live notice compares 18 layers at 4 shards',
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
      'gap: findings can be acknowledged or reported, but no parity check exists to pin to the season report with both fingerprint values; verifyNightCloseParity exists in the engine with no live caller (L1), and no pin route exists',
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
      'gap: there is no parity card; probe status text and raw codes are rendered without a word-plus-icon verdict. L3 (Low): the shard keys are zero-padded loop indices, not the chunk ids the docs describe',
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
      'gap: there is no shard note and no timing-only result state in the integrity probes; M2 (Medium) also means no committed golden digest would catch a regression shared by both close paths',
    );
    await expect(page.getByText(/not a multi-worker test/i)).toBeVisible();
    await expect(page.getByText(/insufficient evidence/i)).toBeVisible();
  });
});

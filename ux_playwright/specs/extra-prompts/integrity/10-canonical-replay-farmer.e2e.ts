import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';

/**
 * Canonical replay farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Runs page's Replay view, the Integrity
 * desk's Canonical Hash card, the manifest card, and the re-run compare.
 *
 * Analysis (Partially supported): Partially supported - canonical hashing is
 * one source (`core/canonical.ts:56`, `facade.ts:444-449`), the journal,
 * outcome banner and replay frames all show state hashes, and the Runs page
 * has a read-only manifest verify with a separate state-invariant verdict
 * (`runs.ts:828-879`, `RunDetail.tsx:729-789`), but no surface names the hash
 * "canonical", compares a replay against a reference end hash, names the
 * first divergence, re-runs a seed, or separates "hash matches" from "domain
 * valid" as two visible lines.
 */
const prompt = loadPrompt('extra-prompts/integrity/10-canonical-replay-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The hash shown before and after an action is the canonical hash.', async ({
    page,
  }) => {
    await startFarm(page);
    await page
      .locator('button[data-game-action]:not([disabled])')
      .first()
      .click();
    const action = page.getByRole('dialog');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    await action.getByRole('button', { name: 'Review' }).click();
    // The preview step really is the confirmation gate.
    await expect(
      action.getByRole('button', { name: /^(Do it|Run check)$/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no canonical hash chip with its source exists; the preview shows a truncated state digest with no canonical badge',
    );
    await expect(action.getByText(/canonical/i).first()).toBeVisible();
  });

  test('A replay reproduces every frame or names the first divergence.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: Guided Farm has no replay view; replay lives on the Runs page route and is not part of the play surface',
    );
    await expect(page.getByText(/first divergence at frame/)).toBeVisible();
  });

  test('Manifest verification compares the sealed artifact with the recorded hash.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no manifest card exists in Guided Farm, so the sealed artifact is never compared with a recorded hash',
    );
    await expect(page.getByText(/recorded hash/)).toBeVisible();
  });

  test('A hash-valid but domain-invalid state is flagged separately.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no domain validity result is published in Guided Farm and no gap card separates hash validity from invariant validity',
    );
    await expect(page.getByText(/Invariant failed/)).toBeVisible();
  });

  test('An unavailable check says "unavailable", never "verified".', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no hash or manifest check is exposed, so there is no unavailable state to distinguish from "verified"',
    );
    await expect(page.getByText(/check unavailable/)).toBeVisible();
  });

  test('The hash chip shows one canonical value with its source, and the replay never shows intermediate hashes for one action.', async ({
    page,
  }) => {
    await startFarm(page);
    await page
      .locator('button[data-game-action]:not([disabled])')
      .first()
      .click();
    const action = page.getByRole('dialog');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no canonical hash chip; the preview prints a truncated digest without a source and the canonical word never appears',
    );
    await action.getByRole('button', { name: 'Review' }).click();
    expect(await action.getByText(/^State /).count()).toBeGreaterThan(0);
    await expect(action.getByText(/^State /).first()).toContainText(/canonical/);
  });

  test('The first divergence is named by frame index with both hashes, and one click opens that frame.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no replay timeline exists in Guided Farm, so a divergent frame is never named or opened',
    );
    await expect(page.getByText(/frame \d+/)).toBeVisible();
  });

  test('The manifest card shows the sealed and recorded hashes together before any "verified" word.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no manifest card or sealed hash is shown anywhere in Guided Farm',
    );
    await expect(page.getByText(/sealed hash/)).toBeVisible();
  });

  test('The domain gap card keeps "Hash matches" and "Invariant failed" on separate lines, never merged into a pass.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no domain gap card exists; the farm publishes no invariant result beside a hash verdict',
    );
    await expect(page.getByText(/Hash matches/)).toBeVisible();
  });

  test('A test would fail if the facade hash and the canonical hash disagreed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('button', { name: /^Try it/ })).toBeVisible();
    await office.getByRole('button', { name: /^Try it/ }).click();
    const drawer = page.getByRole('dialog', {
      name: 'Try it - integrity probes',
    });
    await expect(drawer.getByText('Probe families', { exact: true })).toBeVisible();
    await expect(drawer.getByText('Replay', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no labelled probe compares the facade hash with the canonical hash; the probe families are Dry run, Replay, Alias, Phase lock, Batch and Gate',
    );
    await expect(drawer.getByText(/bit-identical/)).toBeVisible();
  });
});

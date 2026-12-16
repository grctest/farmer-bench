import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice, sessionDetail } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';

/**
 * Catalog reference ban farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Integrity desk's Catalog Binding card,
 * the run header bundle chip, the id-versus-definition row, and the catalog
 * diff.
 *
 * Analysis (Partially supported): Partially supported - the engine proves at
 * create, restore and every commit that state holds catalog ids rather than
 * live catalog objects and stamps each run with a catalog hash
 * (`catalog-reference.ts:96-116`, `facade.ts:219`, `:269`, `:307`,
 * `:343-349`), but the player sees only a truncated hash chip and, deep on the
 * Runs page, two unlabelled hash rows: there is no id-versus-definition table,
 * catalog diff, leak card or reload compare.
 *
 * Results (prompt_results/agent-extra-readiness/integrity/catalog-reference-ban-farmer):
 * Pass with one binding gap and three defense-in-depth gaps; the guard is
 * live at create, restore, phase commit and session boot; findings 1 medium
 * (CAT-01 replay/resume skips the catalog-hash compare), 3 low (CAT-02
 * tool-returned state unchecked, CAT-03 fingerprint backstop, CAT-04
 * applyFieldZones boundary).
 */
const prompt = loadPrompt('extra-prompts/integrity/09-catalog-reference-ban-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Stored state shows catalog ids, never object references.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Records' }).click();
    await expect(
      office.getByRole('heading', { name: 'Identity registry' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no binding card exposes stored state, so a stored catalog id cannot be told apart from a resolved catalog object',
    );
    await expect(office.getByText(/copied id/)).toBeVisible();
  });

  test("A catalog edit between sessions does not change a saved run's stored ids or behavior.", async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details', { exact: true }).click();
    await expect(page.getByText(/horizon \d+d · day of year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no catalog editor in the Guided Farm, so an edit between sessions cannot be tried, and no binding report compares a saved run; CAT-01 records replay --resume builds a session without comparing the stored catalog hash',
    );
    await expect(page.getByRole('button', { name: /^catalog / })).toBeVisible();
    await expect(page.getByText(/saved run unchanged/)).toBeVisible();
  });

  test('The run header shows the bundle it was saved against.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details', { exact: true }).click();
    const chip = page.getByRole('button', { name: /^catalog / });
    await expect(chip).toBeVisible();
    // Results (stage 2): the bundle hash is content-derived over every domain
    // plus provenance and re-verified on cache hits (loader.ts:421-457,
    // 209-218), so the chip's title is the pinned bundle identity, not a
    // display-only truncation.
    await expect(chip).toHaveAttribute('title', /Catalog pin .* click to copy/);
    // The full bundle hash is reachable from the chip's title even though the
    // chip itself truncates to 12 characters.
    await expect(chip).toHaveAttribute('title', /[0-9a-f]{16,}/);
  });

  test('A held reference is shown as a leak with the field named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Records' }).click();
    await expect(
      office.getByRole('heading', { name: 'Identity registry' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the leak probe and its card do not exist; nothing reports a state field holding a catalog object',
    );
    await expect(office.getByText(/held reference/)).toBeVisible();
  });

  test('An unavailable hash says "unavailable", never "matches".', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details', { exact: true }).click();
    await expect(page.getByText(/horizon \d+d · day of year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the chip shows one hash with no saved-versus-current comparison, so an unavailable hash has no state of its own; when the hash is missing the chip is hidden entirely',
    );
    await expect(page.getByRole('button', { name: /^catalog / })).toBeVisible();
    await expect(page.getByText(/hash unavailable/)).toBeVisible();
  });

  test('The id row shows the stored id and the resolved definition as two labelled columns, never one merged value.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Records' }).click();
    await expect(
      office.getByRole('heading', { name: 'Identity registry' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no binding table with an id row - records show a merged "kind: id" chip with no resolved definition column',
    );
    await expect(office.getByText(/resolved definition/)).toBeVisible();
  });

  test('The bundle chip names the saved bundle and the current bundle together; a mismatch is a worded finding, not a colour.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details', { exact: true }).click();
    await expect(page.getByText(/horizon \d+d · day of year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the chip shows only the saved catalog hash; the current bundle is never shown beside it and a mismatch has no wording',
    );
    await expect(page.getByRole('button', { name: /^catalog / })).toBeVisible();
    await expect(page.getByText(/current bundle/)).toBeVisible();
  });

  test('The reload compare lists added, removed and unchanged ids with counts that sum to the stored total.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Records' }).click();
    await expect(office.getByText(/\d+ visible records/)).toBeVisible();
    // Results (stage 6): a snapshot read re-verifies its canonical hash and
    // the state invariants, so a reload reproduces the same stored id set -
    // zero added, zero removed, every id unchanged.
    const sessionId = new URL(page.url()).searchParams.get('session') ?? '';
    const first = await sessionDetail(page.request, sessionId);
    const firstIds = new Set(
      (first.context?.records ?? []).map((record) => record.id),
    );
    const reloaded = await sessionDetail(page.request, sessionId);
    const reloadedIds = (reloaded.context?.records ?? []).map(
      (record) => record.id,
    );
    const reloadedSet = new Set(reloadedIds);
    const added = [...reloadedSet].filter((id) => !firstIds.has(id));
    const removed = [...firstIds].filter((id) => !reloadedSet.has(id));
    const unchanged = [...firstIds].filter((id) => reloadedSet.has(id));
    expect(reloadedIds.length, 'the reload lists every row it stored').toBeGreaterThan(0);
    expect(added, 'added ids after reload: none').toEqual([]);
    expect(removed, 'removed ids after reload: none').toEqual([]);
    expect(
      added.length + removed.length + unchanged.length,
      'added + removed + unchanged equals the stored total',
    ).toBe(firstIds.size);
    test.fail(
      true,
      'gap: there is no reload compare; the registry only counts the records currently visible',
    );
    await expect(office.getByText(/unchanged ids/)).toBeVisible();
  });

  test('The leak card names the field path and the object type, and a held reference is never displayed as a stored id.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Records' }).click();
    await expect(
      office.getByRole('heading', { name: 'Identity registry' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no leak card - no field path or object type is ever reported',
    );
    await expect(office.getByText(/field path/)).toBeVisible();
  });

  test("A test would fail if editing a catalog entry changed a saved run's stored id set.", async ({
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
      'gap: no labelled probe compares a saved id set before and after a catalog edit; the probe families are Dry run, Replay, Alias, Phase lock, Batch and Gate',
    );
    await expect(drawer.getByText(/stored id set/)).toBeVisible();
  });
});

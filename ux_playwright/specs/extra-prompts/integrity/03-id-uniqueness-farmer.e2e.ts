import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openAction, openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { noOverflow360 } from '../../../support/probes.ts';

/**
 * Id-uniqueness farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Integrity desk's Identity Registry, the
 * pivot timeline, the collision card, and the run report's id section.
 *
 * Analysis (Partially supported): Partially supported - the engine mints ids
 * above a persisted high-water mark and the desk lists records with a
 * cross-kind duplicate warning, but no player surface shows retired or minted
 * counts, a sell/re-buy pivot, a per-tick check or an exported id evidence
 * trail.
 */
const prompt = loadPrompt('extra-prompts/integrity/03-id-uniqueness-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Sell then re-buy mints new ids and never reuses a retired one.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Records' }).click();
    await expect(
      office.getByRole('heading', { name: 'Identity registry' }),
    ).toBeVisible();
    await expect(
      office.getByText(/Active, retired and minted identity counts are not published/),
    ).toBeVisible();
    await expect(office.getByText(/\d+ visible records/)).toBeVisible();
    test.fail(
      true,
      'gap: the registry publishes no active/retired/minted counts and no pivot timeline, so a sell then re-buy pivot cannot be observed',
    );
    await expect(
      office.getByRole('heading', { name: 'Pivot timeline' }),
    ).toBeVisible();
  });

  test('The cross-check covers all twelve collections plus machine and operator ids.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Records' }).click();
    await expect(office.getByText(/\d+ visible records/)).toBeVisible();
    await expect(office.getByText(/\d+ kinds/)).toBeVisible();
    // The cross-kind comparison exists, but only over the visible record slice.
    await expect(
      office.getByText('Duplicate ids', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no cross-collection check and the registry counts only the kinds present in this run - no twelve-collection plus machine/operator coverage is stated',
    );
    await expect(office.getByText(/14 of 14 collections/)).toBeVisible();
  });

  test('A collision names both owners and both collections.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Records' }).click();
    await expect(office.getByText('Duplicate ids', { exact: true })).toBeVisible();
    await expect(
      office.getByText(/Collisions are listed by id with every owning kind named/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a duplicate is a one-line warning listing kinds, with no collision card naming both owners (record ids) and both collections',
    );
    await expect(
      office.getByRole('heading', { name: 'Collision card' }),
    ).toBeVisible();
  });

  test('A tick where the check did not run is shown as "not checked", never "passed".', async ({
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
      'gap: there is no per-tick check, so its third "not checked" state does not exist; the registry has no tick column at all',
    );
    await expect(office.getByText('not checked', { exact: true })).toBeVisible();
  });

  test('No raw collection key or JSON appears on the registry; ids are monospace and always paired with a display name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Records' }).click();
    const registry = office
      .getByRole('heading', { name: 'Identity registry' })
      .locator('..');
    await expect(registry).toBeVisible();
    const text = await registry.innerText();
    expect(text, 'no raw JSON on the registry').not.toMatch(
      /[{[]\s*"[^"]+"\s*:/,
    );
    // What exists today is a raw collection key with a count.
    await expect(registry.getByText(/[a-z]+ ×\d+/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the registry chips print raw collection keys (e.g. "herd ×3") and no display name sits beside them',
    );
    await expect(office.getByText(/shown by display name/)).toBeVisible();
  });

  test('The uniqueness badge states how many collections were checked.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Records' }).click();
    await expect(office.getByText(/\d+ kinds/)).toBeVisible();
    test.fail(
      true,
      'gap: the registry badge states visible records and kinds, never how many collections were checked',
    );
    await expect(office.getByText(/collections checked/)).toBeVisible();
  });

  test('The sell and buy dialogs state the id consequences before commitment, and the registry receipt names the minted id range after.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: no sell or buy dialog states id consequences ("ids retired, not freed" / "new ids will be minted") and no registry receipt names a minted id range',
    );
    await expect(action.getByText(/ids retired, not freed/i)).toBeVisible();
  });

  test('The registry works at 360 px without horizontal overflow and the collision card returns focus to its row.', async ({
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
      'gap: no collision card exists, so its focus return cannot be exercised',
    );
    await noOverflow360(page, { dialog: true });
    await expect(office.getByRole('button', { name: /Open collision/ })).toBeVisible();
  });

  test('A test names the pivot rule: sell then re-buy mints new ids and no retired id is reused.', async ({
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
      'gap: no labelled probe names the pivot rule; the probe families are Dry run, Replay, Alias, Phase lock, Batch and Gate',
    );
    await expect(
      drawer.getByText(/sell then re-buy mints new ids/),
    ).toBeVisible();
  });
});

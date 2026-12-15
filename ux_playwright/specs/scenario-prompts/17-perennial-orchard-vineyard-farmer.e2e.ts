import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Perennial orchard / vineyard farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Orchard card on the farmstead map; a
 * Block screen with Profile, Care, Yield, Sell, Exit and Season tabs; an
 * orchard calendar; suggestion cards ("The prune window closes in 5 days");
 * journal lines and inbox alerts.
 */
const prompt = loadPrompt('scenario-prompts/17-perennial-orchard-vineyard-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every profile shows years to bearing, cost, training factor and a payback-vs-season warning before establishment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: there is no profile comparison; with no block established the hub only says to establish one, with no years-to-bearing, cost, training factor or payback warning',
    );
    await expect(office.getByText(/years to bearing/i)).toBeVisible();
  });

  test('Establishing a block changes NAV and blocks annual planting on that field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(
        'No perennial block reported. Establish one to start an orchard, vineyard or strawberry stand.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no block can be established from the hub, so neither the NAV change nor the annual-planting exclusion on the field is shown',
    );
    await expect(office.getByText(/annual planting/i)).toBeVisible();
  });

  test('Prune and thin are once-per-year and window-gated, with an overdue alert.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Window alerts')).toBeVisible();
    test.fail(
      true,
      'gap: with no block there are no prune or thin actions to gate; the Window alerts panel only lists what the engine reports and carries no overdue care alert of its own',
    );
    await expect(office.getByText(/already pruned|already thinned/i)).toBeVisible();
  });

  test('Recorded yield history is visibly separate from harvested lots.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Vintage timeline')).toBeVisible();
    await expect(office.getByText('Fruit lots')).toBeVisible();
    test.fail(
      true,
      'gap: the vintage timeline and fruit lots are two panels but neither labels recorded yield as advisory history versus inventory; with no records both show empty states only',
    );
    await expect(office.getByText(/advisory/i)).toBeVisible();
  });

  test('A juvenile block cannot be harvested and states when it will bear.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: no juvenile block exists to refuse a harvest, and the hub names no first-harvest year; the bearing-year refusal is only wired for an established block',
    );
    await expect(office.getByText(/first harvest/i)).toBeVisible();
  });

  test('Selling enforces the lien gate and shows the settled price when a caller price is rejected.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fruit lots')).toBeVisible();
    test.fail(
      true,
      'gap: there is no sell surface for fruit on the desk and no lien chip; a caller-price rejection with the settled price is never shown',
    );
    await expect(office.getByText(/settled price/i)).toBeVisible();
  });

  test('Removing a block releases the field, posts salvage and leaves no residual NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: no exit action exists without a block, so field release, salvage posting and residual NAV are not shown',
    );
    await expect(office.getByText(/salvage/i)).toBeVisible();
  });

  test('The season view separates cash from both NAV bases.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: the desk has no season view and shows no NAV basis at all, so cash cannot be compared against both NAV bases',
    );
    await expect(office.getByText(/NAV basis|NAV bases/i)).toBeVisible();
  });

  test('No raw tool name, JSON or block/lot id appears on a player surface; field and block pickers show human names with acres and bearing year.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: the desk prints record ids in monospace and the Quick actions only offer tools; there is no field or block picker showing a human name with acres and bearing year',
    );
    await plainLanguage(page);
    await expect(office.getByRole('combobox', { name: /block/i })).toBeVisible();
  });

  test('Yield score, crop load and sale quantity are bounded, unit-labelled and defaulted; the weight/price figures distinguish measured from estimated.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: no yield-score, crop-load or sale-quantity control exists without a block, and no figure is marked measured versus estimated',
    );
    await expect(office.getByText(/crop load/i)).toBeVisible();
  });

  test('The establish and sell dialogs show current state (years to bearing, lien) next to the choice and the full deal before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: there is no establish or sell dialog for perennials, so years to bearing and lien state are never shown beside a choice or in a deal preview',
    );
    await expect(office.getByText(/deal before/i)).toBeVisible();
  });

  test('Each action ends in an in-dialog receipt, and the Block screen is reachable at 360 px with no horizontal overflow and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Block board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Block screen and no perennial action receipt; 360 px and axe have only the Perennial desk to run against',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByText(/receipt/i).first()).toBeVisible();
  });

  test('A test names the behaviour: a juvenile block refusing harvest with the bearing year, and the lien gate blocking a sale with its release path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Perennials');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: no juvenile block and no fruit lot exist, so neither the bearing-year harvest refusal nor the lien release path can be named',
    );
    await expect(office.getByText(/release path/i)).toBeVisible();
  });
});

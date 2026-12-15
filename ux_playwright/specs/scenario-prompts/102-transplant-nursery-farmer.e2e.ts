import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Plug-and-transplant nursery farmer (plug as the product) - gameplay UX
 * prompt
 *
 * Where it appears (Guided Farm): a Nursery card on the farmstead map; a Bench
 * screen with Tray, Ready, Windows and Season tabs; transplant alerts in the
 * inbox; the field stand card with a replant action; the weather strip;
 * suggestion cards.
 */
const prompt = loadPrompt('scenario-prompts/102-transplant-nursery-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every batch shows a unique id, a cell cap, a ready date and an expiry.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the bench batch card does not show a unique id, cell cap, ready date and expiry together',
    );
    await expect(office.getByText(/ready date/i)).toBeVisible();
    await expect(office.getByText(/expiry|expires/i)).toBeVisible();
  });

  test('Plant-out consumes exactly one batch into a planting work order and never silently plants direct seed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no plant-out dialog that names the batch and the planting work order before consuming it',
    );
    await expect(office.getByText(/work order/i).first()).toBeVisible();
  });

  test('Readiness and expiry alerts name the next enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no readiness or expiry alert names the next enabling action (plant out, discard).',
    );
    await expect(office.getByText(/plant it or lose it|plant out/i)).toBeVisible();
  });

  test('A missed window leaves the tray and the field intact with a recovery action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no missed-window state that preserves the tray and field and offers a recovery action',
    );
    await expect(office.getByText(/window is closed/i)).toBeVisible();
  });

  test("A weather event's effect on the stand is attributed in the journal, and no batch-health value is invented if the engine does not publish one.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the journal does not attribute weather events to a field stand, and batch health is neither shown nor explicitly "not tracked"',
    );
    await expect(office.getByText(/not tracked/i)).toBeVisible();
  });

  test('The establishment bonus shown is the settled, capped value.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the establishment bonus is not shown as a settled, capped value on the stand card',
    );
    await expect(office.getByText(/capped/i)).toBeVisible();
  });

  test('The two-cycle comparison separates plug cost, labour and lost batches from sale net.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no two-cycle comparison separating plug cost, labour and lost batches from sale net',
    );
    await expect(office.getByText(/plug cost/i)).toBeVisible();
  });

  test('No raw tool name, JSON or internal id on the Bench or the plant-out dialog; the batch handle is T-14 and matches the tray card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    await noEngineIds(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: batches are not shown with a T-14 style handle that matches between the tray card and the plant-out dialog',
    );
    await expect(office.getByText(/\bT-\d+\b/)).toBeVisible();
  });

  test('Every number is bounded, unit-labelled and defaulted: cells 1..cap, planting date today, days to ready and expiry, $/tray and plants per acre.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no bounded cells field, planting-date default, days-to-ready/expiry, $/tray or plants-per-acre readout is rendered',
    );
    await expect(office.getByText(/of \d+ cells/)).toBeVisible();
  });

  test('The deal is visible before commitment: batch, field, work-order resources, capped bonus and forecast band before Confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the plant-out preview does not restate the batch, field, work-order resources, capped bonus and forecast band before Confirm',
    );
    await expect(office.getByText(/forecast band/i)).toBeVisible();
  });

  test('Planting ends in an in-dialog receipt, and 360 px has no horizontal overflow with axe serious/critical clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: planting hands off to the generic action dialog, so there is no in-dialog planting receipt to check',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByText(/batch consumed/i)).toBeVisible();
  });

  test('A test names the behaviour: a ready batch is consumed exactly once and an empty tray never falls back to direct seed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no ready-batch consumption state and no empty-tray refusal that rules out direct seed are rendered',
    );
    await expect(office.getByText(/no tray batch selected/i)).toBeVisible();
  });
});

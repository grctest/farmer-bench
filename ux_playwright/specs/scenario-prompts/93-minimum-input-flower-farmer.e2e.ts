import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Minimum-input flower farmer (low-cost cut-stem min/max) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Flower desk with a **Frugal plan card**
 * (seed choice, inputs skipped, saved dollars to date), a **Stand card** with
 * a stress trend, a **Hand-cut panel**, a **Lean cooler strip**, a **Direct
 * sale** panel, and a **Compare** drawer that puts the low-input margin beside
 * a high-input baseline. Suggestion cards, journal and inbox.
 */
const prompt = loadPrompt('scenario-prompts/93-minimum-input-flower-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The cheapest eligible seed is identifiable without buying anything.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Market desk lists input prices but nothing marks the cheapest eligible flower seed, and no flower seed lot list exists',
    );
    await expect(office.getByText(/cheapest/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Direct seeding is presented as a real path with its seed unit and rate shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Crop desk has no direct-seed path with a seed unit and a per-acre rate; planting is a generic action form',
    );
    await expect(office.getByText(/direct seed/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test("Skipping an input shows the saved cost and an honest statement of the risk, and the stand's stress visibly responds if the engine models it.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: no skip-input control exists, so neither the saved cost, the risk statement nor a stand stress response is shown',
    );
    await expect(office.getByText(/expected grade loss/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A hand cut posts a real labour charge and shows hours and fatigue.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no hand-cut panel - no owner hours, fatigue before/after or per-cut labour charge line',
    );
    await expect(office.getByText(/owner hours/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A no-cooler lot shows its actual shelf life, and a hidden cooler requirement never blocks the sale.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no lean cooler strip exists, so a no-cooler lot never shows its actual shelf life, and the florist bench still gates the sale on a serviceable cooler',
    );
    await expect(office.getByText(/shelf life/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The sale price is engine-settled and the ticket shows grade and quantity.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no direct-sale ticket shows a settled price with grade and quantity; sale prices only appear inside generic action forms',
    );
    await expect(
      office.getByText(/set by the market|engine-settled/i).first(),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('The compare drawer labels every row as estimate or settled and reconciles saved against lost.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no Compare drawer exists that puts low-input margin beside a high-input baseline or reconciles saved against lost',
    );
    await expect(office.getByText(/saved.*lost|lost.*saved/i).first()).toBeVisible(
      { timeout: 1_000 },
    );
  });

  test('Each stage (orientation, establishment, tending, cutting, grading, holding, sale) has a player-facing surface with an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: only the generic Processing desk exists - there is no Frugal plan, stand, hand-cut, lean cooler, direct sale or compare surface with its enabling action',
    );
    await expect(
      office.getByRole('heading', { name: /Frugal plan/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('No raw tool name, JSON or lot id appears on the Frugal plan card, Stand card or sale ticket; seed lots, fields, lots and buyers are picked from named lists.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: processing records lead with raw lot ids in monospace, and no seed lot, field, lot or buyer picker exists',
    );
    await expect(office.getByText(/named list/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A skip preview shows the saved cost and the risk in the same block before it is confirmed, and the receipt states what was saved and what was lost so far.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: no skip preview exists, so the saved cost and the accepted risk are never shown in one block, and no receipt states saved versus lost',
    );
    await expect(office.getByText(/saved so far|lost so far/i).first()).toBeVisible(
      { timeout: 1_000 },
    );
  });

  test('The cheapest seed is marked on its row with its unit price, and any short fill is shown, not hidden.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Input prices list carries unit prices but no "cheapest" marker and no short-fill line; seed ordering is a generic action form',
    );
    await expect(office.getByText(/short fill/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The no-cooler shelf life is always a labelled value ("not tracked" when unknown, never 0), and no sale is blocked by a hidden cooler requirement.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no no-cooler holding row exists, so shelf life is never a labelled value and the cooler requirement stays a gate the player only discovers in the florist bench',
    );
    await expect(office.getByText(/not tracked/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: the Farm office stays open on Escape (only its Close button closes it), and the Flower desk this criterion names does not exist',
    );
    await expect(office).toBeHidden({ timeout: 1_000 });
  });
});

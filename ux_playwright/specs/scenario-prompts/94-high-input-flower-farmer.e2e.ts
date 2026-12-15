import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * High-input premium flower farmer (protected, irrigated, contracted stems) -
 * gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Flower desk with a **Structure card**
 * (covered acres, climate regime, energy today), **Batch cards** for
 * transplants, an **Irrigation strip**, a **Pollination card**, a **Contracted
 * florist** panel, and a **Payback** drawer. Suggestion cards, journal and
 * inbox.
 */
const prompt = loadPrompt('scenario-prompts/94-high-input-flower-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The structure card shows covered acres and today's climate regime before any capital is committed.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fleet').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Equipment desk has no Structure card for a protected-flower structure - no covered acres and no climate regime are shown before capital',
    );
    await expect(
      office.getByRole('heading', { name: /Structure card/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('A transplant batch shows its cells, capacity and expiry, and is consumed once on planting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: no transplant batch card shows cells, capacity or expiry, and no plant action is proven to consume the batch once',
    );
    await expect(office.getByText(/transplant batch/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A climate regime shows its nightly energy cost before it is set, and the cost posts to the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no climate regime control and no per-night energy preview; energy is only reported after the fact as kWh on the water desk',
    );
    await expect(office.getByText(/per night|nightly/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Irrigation and fertigation show a charge and the live factor they change, or an honest "no modeled effect".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: the irrigation planner shows stage weight and tariff but no pre-commit charge and live factor, and there is no fertigation action at all',
    );
    await expect(office.getByText(/no modeled effect/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Hive siting shows the pollination factor and a bloom-spray risk before the spray.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Apiary desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: hive placement is not tied to a pollination factor or to a bloom-spray risk before a spray; the apiary desk only lists hives and forage',
    );
    await expect(office.getByText(/bloom-spray risk/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A cut mints a lot with provenance and the stand stays open for repeat cuts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no cut action exists, so no lot is minted with provenance and no stand is kept open for a repeat cut',
    );
    await expect(office.getByText(/stand stays open/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A contract shows grade, quantity, delivery window, standing and documents before signing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no contracted-florist panel exists showing grade, quantity, window, standing and documents before signing; contracts are only records and action forms',
    );
    await expect(
      office.getByRole('heading', { name: /Contracted florist/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('The payback drawer separates settled revenue from estimates and never claims payback without evidence.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Portfolio').first()).toBeVisible();
    test.fail(
      true,
      'gap: no Payback drawer exists; the finance desk shows revenue, cost and margin slices without separating settled from estimated lines or a payback bar',
    );
    await expect(office.getByText(/not yet demonstrated/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Each stage (orientation, transplants, protection, irrigation, pollination, cutting, contracts) has a player-facing surface with an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: the stages are scattered across generic desks - no Structure card, Batch cards, Pollination card, Contracted florist panel or Payback drawer exists with its enabling action',
    );
    await expect(
      office.getByRole('heading', { name: /Irrigation strip/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('No raw tool name, JSON or id appears on the Structure card, batch cards or contract panel; batches, fields, hives and contracts are picked from named lists.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fleet').first()).toBeVisible();
    test.fail(
      true,
      'gap: fleet and record rows lead with raw record ids in monospace, and no batch, hive or contract picker exists',
    );
    await expect(office.getByText(/named list/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The climate dialog shows the nightly energy cost and cash after before the regime is set, and the receipt posts the kWh and dollars.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no climate dialog, so neither the nightly cost nor cash after is previewed, and no receipt posts kWh and dollars together',
    );
    await expect(office.getByText(/cash after/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A contract is disabled with its visible reason, and a missing factor or document is labelled rather than shown as neutral.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: contract rows carry no disabled state with a reason, and no missing factor or document is labelled (there is no pollination factor or contract document surface)',
    );
    await expect(office.getByText(/below spec/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk').first()).toBeVisible();
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: the Farm office stays open on Escape (only its Close button closes it), and the climate dialog this criterion names does not exist',
    );
    await expect(office).toBeHidden({ timeout: 1_000 });
  });

  test('A test names the payback honesty rule: the drawer never shows a positive payback while any revenue line is still an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Portfolio').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no payback drawer and no estimate-versus-settled split for revenue, so the honesty rule cannot be shown or checked',
    );
    await expect(office.getByText(/not yet demonstrated/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });
});

import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Seed-production farmer (seed SKUs as the product) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Seed desk with a Seed lot board; a Purity
 * card (isolation, refuge); a Saved-seed alert card; a Relicense drawer; a
 * Seed ticket; suggestion cards ("Isolation buffer short on Field 2 - 180 m of
 * 200 m"); journal and inbox.
 */
const prompt = loadPrompt('scenario-prompts/99-seed-production-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every lot shows its SKU approval state and purity state beside its value.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Seed production').first()).toBeVisible();
    test.fail(
      true,
      'gap: a fresh farm has no seed lots, so the Seed production card renders only its empty state - no lot row with SKU approval and purity beside its value can be observed',
    );
    await expect(
      office.getByRole('heading', { name: /Seed lot board/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('Isolation and refuge show required versus actual with a breach consequence.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Seed production').first()).toBeVisible();
    test.fail(
      true,
      'gap: no purity card exists on a fresh farm; the card code can show metres/acres when a lot exists, but the breach consequence stays "Not published"',
    );
    await expect(office.getByText(/breach consequence/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A saved-seed refusal offers the relicense path and its engine quote.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Seed production').first()).toBeVisible();
    test.fail(
      true,
      'gap: no saved-seed lot and no refusal exist on a fresh farm, so the relicense path and its engine quote are never offered',
    );
    await expect(office.getByText(/relicense/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The relicense field marks any typed price as ignored.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Seed production').first()).toBeVisible();
    test.fail(
      true,
      'gap: no relicense drawer with a price field exists, so a typed price is never marked as ignored',
    );
    await expect(office.getByText(/ignored/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The seed ticket settles through the specialty path and says so.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Seed production').first()).toBeVisible();
    test.fail(
      true,
      'gap: no seed ticket is shown on a fresh farm, so no settlement line states that the lot settles through the specialty path',
    );
    await expect(office.getByText(/specialty path/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('No raw tool name, JSON or id appears on the Seed lot board, purity card or seed ticket; lots are picked by crop, variety and SKU.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Seed production').first()).toBeVisible();
    test.fail(
      true,
      'gap: the seed card prints a raw lot id in monospace and there is no lot picker by crop, variety and SKU badge',
    );
    await expect(office.getByText(/SKU badge/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Planting shows the SKU gate, isolation and refuge margins before it commits, and a saved-seed refusal keeps the inputs with the relicense path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Seed production').first()).toBeVisible();
    test.fail(
      true,
      'gap: the plant action form shows no SKU gate, isolation or refuge margins, and a saved-seed refusal keeps no inputs with a relicense path',
    );
    await expect(office.getByText(/SKU gate/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The relicense field visibly marks a typed price as ignored and confirms the engine quote, and the receipt is the engine amount.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Seed production').first()).toBeVisible();
    test.fail(
      true,
      'gap: no relicense field and no engine quote exist, so a typed price cannot be marked ignored and no receipt shows the engine amount',
    );
    await expect(office.getByText(/engine (quote|sets the price)/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Seed production').first()).toBeVisible();
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: the Farm office stays open on Escape (only its Close button closes it), and the Seed desk the criterion names is only a section on the Crop desk',
    );
    await expect(office).toBeHidden({ timeout: 1_000 });
  });

  test('A test names the seed settlement rule: a seed lot settles through the specialty path and never as a commercial grain lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Seed production').first()).toBeVisible();
    test.fail(
      true,
      'gap: no seed lot or seed ticket exists on a fresh farm, so the specialty-path settlement cannot be exercised against the grain default',
    );
    await expect(office.getByText(/never as a commercial grain lot/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });
});

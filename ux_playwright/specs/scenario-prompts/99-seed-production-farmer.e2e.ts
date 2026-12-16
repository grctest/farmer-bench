import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Seed-production farmer (seed SKUs as the product) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Seed desk with a Seed lot board; a Purity
 * card (isolation, refuge); a Saved-seed alert card; a Relicense drawer; a Seed
 * ticket; suggestion cards ("Isolation buffer short on Field 2 - 180 m of 200
 * m"); journal and inbox.
 *
 * Analysis (Partially supported): the Seed production card already reads each
 * lot's SKU identity, purity, isolation, refuge, licence and saved-seed state
 * from the server, and offers relicense, isolation filing and specialty sale
 * entry points, but there is no purity card with a breach consequence, no
 * seed-ticket line items, no SKU-gate preview at planting, and the $500
 * relicense has no preview while its receipt path may be unreachable.
 *
 * Results (prompt_results/agent-readiness-v6/seed-production-farmer): not
 * functional for the persona; F99-01 (Critical) finds no way to produce,
 * condition or sell a certified seed SKU, F99-02 shows the stewardship fine is
 * not idempotent per lot and F99-03 shows the SKU gate fails open without a
 * programme id.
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
    // The card teaches its empty state on a fresh farm.
    await expect(
      office.getByText(/No seed lots yet/i).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no seed lot exists yet, so no row can show SKU approval and purity beside its value even though the card row reads the projection when a lot exists; Results F99-01 (Critical) shows harvest never converts a grain lot into a seed lot, so the persona\'s product cannot exist',
    );
    await expect(
      office.getByRole('heading', { name: /Seed lot board/i }),
    ).toBeVisible();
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
      'gap: gates are inline text spans, not a purity card with paired required/actual margins, and the breach consequence is Not published by the server; Results stage 2 verifies the 50 m isolation, refuge share and off-type tolerance are real and a breach is priced at settlement, while F99-03 lets the SKU half fail open',
    );
    await expect(office.getByText(/breach consequence/i).first()).toBeVisible();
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
      'gap: the in-row saved-seed block names the fine and the receipt requirement but shows no refused planting and offers no certified-seed alternative or engine quote; Results F99-02 (High) shows a retried blocked plant can post the 50,000-cent fine again, and F99-04 (Medium) shows the receipt is an untyped application string',
    );
    await expect(office.getByText(/relicense/i).first()).toBeVisible();
    await expect(office.getByText(/engine quote/i).first()).toBeVisible();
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
      'gap: the relicense button opens the generic form prefilled with the lot - there is no price field, so a typed value is never echoed as ignored; Results stage 4 confirms relicense_seed reads only the seed lot id, so no caller price is read at all',
    );
    await expect(office.getByText(/ignored/i).first()).toBeVisible();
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
      'gap: the ticket is a stub with an estimate badge, programme, window, quantity and premium - the specialty path label appears only in a receipt subtitle, never on the lot or ticket, and base price, fees and net are unpublished; Results F99-01 finds no registered tool sells seed, so a seed SKU has no settlement branch',
    );
    await expect(office.getByText(/specialty path/i).first()).toBeVisible();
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
      'gap: the seed card prints raw lot ids in monospace, the seed-lot picker options are "productId (lotId)" only, and there is no purity card or lot picker by crop, variety and SKU.',
    );
    await expect(
      office.getByRole('combobox', { name: /seed lot/i }),
    ).toBeVisible();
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
      'gap: seedLotId is an optional "More options" field, the SKU gate runs inside plant_field after commit, and no pre-plant check or inline relicense action exists; Results F99-03 (High) shows seedSkuGateMet returns true when programmeId is undefined, so an unlinked plant bypasses the gate',
    );
    await expect(office.getByText(/SKU gate/i).first()).toBeVisible();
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
      'gap: there is no relicense drawer and no price field - the $500 posting cannot be previewed because the inputs domain is not dry-runnable, and the seed_receipt marker has no writer in this tree; Results F99-04 shows the receipt precondition is only an untyped application string',
    );
    await expect(office.getByText(/engine (quote|sets the price)/i).first()).toBeVisible();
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
      'gap: the Farm office stays open on Escape (only its Close button closes it), and the Seed desk is only a section on the Crop desk.',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office).toBeHidden();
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
      'gap: no seed lot or seed ticket exists on a fresh farm, so the specialty-path settlement cannot be exercised against the grain default; Results F99-01 shows harvest writes ordinary grain lots with only a germination field and identityPreservedSettlementCents prices bushel commodity lots',
    );
    await expect(
      office.getByText(/never as a commercial grain lot/i).first(),
    ).toBeVisible();
  });
});

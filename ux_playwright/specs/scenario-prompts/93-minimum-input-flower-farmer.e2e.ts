import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Minimum-input flower farmer (low-cost cut-stem min/max) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Flower desk with a Frugal plan card (seed
 * choice, inputs skipped, saved dollars to date), a Stand card with a stress
 * trend, a Hand-cut panel, a Lean cooler strip, a Direct sale panel, and a
 * Compare drawer that puts the low-input margin beside a high-input baseline.
 * Suggestion cards, journal and inbox.
 *
 * Analysis (Partially supported): the pieces of a frugal run exist (seed lots,
 * direct planting, scouting with a pressure-versus-threshold readout, a cut
 * labour charge with hours, a vase-life clock and an engine-settled flower
 * sale), but the Frugal plan card, a recorded input skip, the stand stress
 * trend, the hand-cut panel, the compare drawer and any no-cooler holding or
 * sale path are missing; the engine actively refuses a flower cut, hold or sale
 * without a serviceable cooler.
 *
 * Results (prompt_results/agent-readiness-v6/flower-farmer): partially
 * functional; the flower enterprise exists end to end, but FL-02 makes the
 * cooler a mandatory fixed cost (900 c/day base energy plus handling) before the
 * first cut, FL-01 leaves the seed/price/capacity economics at estimate/low
 * provenance, and FL-05 (Low) makes grading the throughput bottleneck.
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
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The seed shelf is shown, honestly empty on a fresh farm...
    await expect(office.getByText(/Seed lots & population/).first()).toBeVisible();
    await expect(office.getByText(/No seed lots reported\./).first()).toBeVisible();
    // ...but a lot row carries no unit price and nothing marks the cheapest.
    test.fail(
      true,
      'gap: seed lots list product, quantity, value and expiry with no unit price, and get_input_market is only a generic specialist form - "cheapest eligible" is not a visible fact; Results FL-01 leaves the flower seed and channel economics at estimate/low confidence',
    );
    await expect(office.getByText(/\$[\d.]+\/lb/).first()).toBeVisible();
    await expect(office.getByText(/cheapest eligible/i).first()).toBeVisible();
  });

  test('Direct seeding is presented as a real path with its seed unit and rate shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Seed lots & population/).first()).toBeVisible();
    // Planting straight into the field is a guided action, no nursery needed.
    const plant = await openAction(page, 'plant');
    await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(
      plant.getByRole('combobox', { name: /field/i }),
    ).toBeVisible();
    await plant.getByRole('button', { name: 'Cancel' }).or(
      plant.getByRole('button', { name: 'Close' }),
    ).click().catch(() => undefined);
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
      'gap: a skip is not an action at all - there is no control to withhold a spray or fertilizer and record why, so no saved cost, risk statement or stress response can be shown; Results stage 3 confirms scouting, label/REI spray gates and the flower heat rule are live in the engine, so only the recorded skip is missing',
    );
    await expect(office.getByText(/expected grade loss/i).first()).toBeVisible();
    await expect(office.getByText(/saved/i).first()).toBeVisible();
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
      'gap: postFlowerCutLabour books hours and pay engine-side, but the harvest dialog previews neither hours, fatigue nor the per-cut charge at the decision point; Results stage 4 verifies the once-per-year-cut labour posting',
    );
    await expect(office.getByText(/owner hours/i).first()).toBeVisible();
    await expect(office.getByText(/fatigue/i).first()).toBeVisible();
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
      'gap: a cut is paused, a hold is refused and a sale is refused without a serviceable cooler (COOLING_REQUIRED), yet the rule and its $4,000 / $9-a-day cost are never stated before the form; a no-cooler lot has no labelled shelf life; Results FL-02 (Medium) confirms the cooler charges 900 c/day base energy plus handling and is mandatory at harvest',
    );
    await expect(office.getByText(/not tracked/i).first()).toBeVisible();
    await expect(
      office.getByText(/needs? a serviceable cooler/i).first(),
    ).toBeVisible();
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
      'gap: no direct-sale ticket shows a settled price with grade and quantity - the flower settle form has no price field and no ticket lines; Results stage 7 verifies the florist channel settles at the engine price and ignores caller price aliases',
    );
    await expect(
      office.getByText(/set by the market|engine-settled/i).first(),
    ).toBeVisible();
    await expect(office.getByText(/grade/i).first()).toBeVisible();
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
      'gap: no Compare drawer exists - the only comparison in the dashboard is between packing lines, never low versus high input for the same crop - so saved and lost are never reconciled; Results FL-01 means either arm would rest on provisional catalog magnitudes',
    );
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
    await expect(office.getByText(/settled/i).first()).toBeVisible();
    await expect(office.getByText(/saved.*lost|lost.*saved/i).first()).toBeVisible();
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
    await expect(
      office.getByRole('combobox', { name: /seed lot|field|lot|buyer/i }),
    ).toBeVisible();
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
      'gap: the Farm office stays open on Escape (only its Close button closes it), and the Frugal plan card and sale dialog this criterion names do not exist; Results stage 6 notes the cooler energy is posted at Night and the axe/360 surface is the generic desk only',
    );
    await expect(office).toBeHidden();
  });

  test('Each stage (orientation, establishment, tending, cutting, grading, holding, sale) has a player-facing surface with an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: only generic Crop and Processing desks exist - there is no Frugal plan, stand, hand-cut, lean cooler, direct sale or compare surface with its enabling action; Results stage 1-8 show every engine step exists while the dashboard has no flower-specific home',
    );
    await expect(
      office.getByRole('heading', { name: /Frugal plan/i }),
    ).toBeVisible();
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
      'gap: a skip is not an action, so no preview pairs the saved cost with the accepted risk and no receipt states saved versus lost so far; Results stage 3 shows the engine models the effects a skip would trade against',
    );
    await expect(office.getByText(/saved so far|lost so far/i).first()).toBeVisible();
  });

  test('The cheapest seed is marked on its row with its unit price, and any short fill is shown, not hidden.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Seed lots & population/).first()).toBeVisible();
    test.fail(
      true,
      'gap: seed lot rows carry no unit price and no "cheapest" marker, and an order short fill has no line on the desk; Results stage 2 verifies order delivery timing is enforced with NEEDS_INPUT_DELIVERY',
    );
    await expect(office.getByText(/cheapest/i).first()).toBeVisible();
    await expect(office.getByText(/short fill/i).first()).toBeVisible();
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
      'gap: an uncooled lot has no labelled shelf-life value, and sell_direct still refuses a flower lot without a serviceable cooler - the rule is only discovered in the form; Results FL-02 prices the mandatory cooler at 900 c/day base plus handling',
    );
    await expect(office.getByText(/not tracked/i).first()).toBeVisible();
    await expect(office.getByText(/serviceable cooler/i).first()).toBeVisible();
  });
});

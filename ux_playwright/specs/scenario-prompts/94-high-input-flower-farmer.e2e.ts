import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * High-input premium flower farmer (protected, irrigated, contracted stems) -
 * gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Flower desk with a Structure card (covered
 * acres, climate regime, energy today), Batch cards for transplants, an
 * Irrigation strip, a Pollination card, a Contracted florist panel, and a
 * Payback drawer. Suggestion cards, journal and inbox.
 *
 * Analysis (Partially supported): the Greenhouse board, nursery batches,
 * irrigation and fertilizer tools, a pollination chip with a bee-hazard
 * warning, specialty contract settlement and the flower enterprise budget all
 * exist, but there is no Structure card with covered acres or today's energy,
 * no stand-level pollination factor tied to the cut, no contracted florist
 * panel with documents and delivery windows, and no payback drawer that
 * separates supported from profitable.
 *
 * Results (prompt_results/agent-readiness-v6/flower-farmer): partially
 * functional; the flower enterprise runs end to end, but FL-01 leaves all
 * flower economics at estimate/low provenance, FL-02 makes the cooler a
 * mandatory 900 c/day cost, and FL-03 carries no separate flower NAV line.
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
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: no Structure card exists - the greenhouse board shows mode, setpoint and humidity per house but not covered acres, capital, NAV or energy today; Results FL-03 (Low) confirms flower value rides the shared inventory and growing-crop NAV buckets with no separate line',
    );
    const card = office.getByRole('region', { name: /structure card/i });
    await expect(card).toBeVisible();
    await expect(card.getByText(/covered acres/i).first()).toBeVisible();
    await expect(card.getByText(/energy today/i).first()).toBeVisible();
  });

  test('A transplant batch shows its cells, capacity and expiry, and is consumed once on planting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The Nursery card is present with an honest empty state on a fresh farm.
    await expect(office.getByText('Nursery').first()).toBeVisible();
    await expect(
      office.getByText(/No nursery batches raised yet/i).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no batch exists on a fresh farm, so cells, capacity, expiry and one-time consumption cannot be observed even though the Nursery card supports them when a batch is raised; Results stage 2 verifies both flower crops have a real transplant path with a 28/35-day ready window',
    );
    await expect(office.getByText(/cells/i).first()).toBeVisible();
    await expect(office.getByText(/expiry|expires/i).first()).toBeVisible();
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
      'gap: manage_greenhouse is a generic specialist form with no current-regime default, no bounded vent or temperature control and no per-night cost preview; energy is only reported after the fact; Results stage 3 confirms greenhouse climate runs with a Night energy charge',
    );
    await expect(office.getByText(/per night|nightly/i).first()).toBeVisible();
    await expect(office.getByText(/kWh/i).first()).toBeVisible();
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
      'gap: the irrigation planner shows stage weight and tariff but no pre-commit charge and live factor, and the fertilizer form shows no yield-factor readout; Results stage 3 verifies irrigation settles soil water and the nutrient path is live',
    );
    await expect(office.getByText(/no modeled effect/i).first()).toBeVisible();
    await expect(office.getByText(/factor/i).first()).toBeVisible();
  });

  test('Hive siting shows the pollination factor and a bloom-spray risk before the spray.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: hive siting assessment is a read-only specialist tool, and the pollination chip is a settled field figure with no bloom-spray risk before a spray; Results stage 3 shows the flower heat rule is now routed for both flower ids (prior AUD-02 first half resolved)',
    );
    await expect(office.getByText(/bloom-spray risk/i).first()).toBeVisible();
    await expect(office.getByText(/pollination factor/i).first()).toBeVisible();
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
      'gap: the engine mints a lot, resets the stand and increments the counter, but the whole-field lot has no cut number and no surface says the stand stays open; Results stage 5 verifies the non-final cut keeps the stand and the final cut clears it',
    );
    await expect(office.getByText(/stand stays open/i).first()).toBeVisible();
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
      'gap: no contracted-florist panel exists showing grade, quantity, window, standing and documents before signing - the florist programme terms live only in engine text and the generic contract book; Results FL-04 (Medium) shows florist sales move the grain elevator counterparty\'s standing',
    );
    await expect(
      office.getByRole('heading', { name: /Contracted florist/i }),
    ).toBeVisible();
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
      'gap: no Payback drawer exists - the flower enterprise panel is a margin against cost, with no capital-versus-settled-revenue payback and no estimate/settled markers; Results FL-01 marks the catalog economics estimate/low and FL-03 leaves no separate flower NAV line',
    );
    await expect(office.getByText(/not yet demonstrated/i).first()).toBeVisible();
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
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
      'gap: the stages are scattered across generic desks - no Structure card, Batch cards, Pollination card, Contracted florist panel or Payback drawer exists with its enabling action; Results stage 1-8 show the engine steps are live and the dashboard is the missing layer',
    );
    await expect(
      office.getByRole('heading', { name: /Irrigation strip/i }),
    ).toBeVisible();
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
      'gap: fleet and record rows lead with raw record ids in monospace, and no batch, hive or contract picker exists; Results FL-02 additionally makes the cooler spec a published prerequisite with a real capital and energy cost',
    );
    await expect(
      office.getByRole('combobox', { name: /batch|hive|contract/i }),
    ).toBeVisible();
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
      'gap: there is no climate dialog, so neither the nightly cost nor cash after is previewed, and no receipt posts kWh and dollars together; Results stage 3 verifies the Night energy charge is real',
    );
    await expect(office.getByText(/cash after/i).first()).toBeVisible();
    await expect(office.getByText(/46 kWh/i).first()).toBeVisible();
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
      'gap: contract rows carry no disabled state with a reason, and no missing factor or document is labelled - there is no pollination factor or contract document surface; Results FL-04 ties florist standing to the elevator counterparty',
    );
    await expect(office.getByText(/below spec/i).first()).toBeVisible();
    await expect(office.getByText(/no hives sited/i).first()).toBeVisible();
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
    await expect(office).toBeHidden();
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
      'gap: there is no payback drawer and no estimate-versus-settled split for revenue, so the honesty rule cannot be shown or checked; Results FL-01 says the flower yield, price and capacity are all estimate/low confidence',
    );
    await expect(office.getByText(/not yet demonstrated/i).first()).toBeVisible();
    await expect(office.getByText(/payback/i).first()).toBeVisible();
  });
});

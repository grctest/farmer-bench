import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  stopSession,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Harvest-logistics farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Harvest desk on the farmstead map; a
 * harvest board of field cards (ready, cutting, waiting, cart assigned); a
 * crew calendar; a straw-fate drawer on each harvested field; suggestion cards
 * ("Field 3 is ripe and no cart is assigned"); journal and inbox lines.
 *
 * Analysis (Partially supported): contractor booking, work-order queues and
 * hauling already have real screens, but the harvest board, grain-cart
 * assignment, straw fate and the harvest ledger the prompt centers on have no
 * Guided Farm surface at all, even though the engine ships a `manage_harvest`
 * tool for them.
 *
 * Results (prompt_results/agent-readiness-v6/harvest-logistics-farmer):
 * partially ready; the tools exist and route to real handlers, the contractor
 * market is regional and reputation-aware with Night settlement, and a booked
 * crew gates hand harvest - findings 2 high, 2 medium, 2 low: cart assignment
 * is alert-only with caller-authored capacity (H33-R1), straw fate is stored
 * but consumed by nothing (H33-R2), custom-crew bookings charge cash without
 * becoming scheduler capacity and the labour is charged twice (H33-R1b), crew
 * records are year-less (H33-R1c) and duplicate cart assignments stack
 * (H33-R1d); economics not established.
 */
const prompt = loadPrompt('scenario-prompts/33-harvest-logistics-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The harvest board names the bottleneck on each field and offers the enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The Field desk exists, with its records and their enabling tools.
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    await expect(office.getByLabel('Search field records')).toBeVisible();
    test.fail(
      true,
      'gap: there is no harvest board - work orders are grouped by engine status, so no one-row-per-field board sorted by bottleneck names the waiting reason with its enabling action',
    );
    const board = office.getByRole('region', { name: 'Harvest board' });
    await expect(board).toBeVisible();
    await expect(board.getByText(/waiting|bottleneck/i).first()).toBeVisible();
    await expect(
      board.getByRole('button', { name: /assign|book|harvest/i }).first(),
    ).toBeVisible();
  });

  test('A cart assignment shows the wait it removes, or an honest "no measured effect yet" state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no cart assignment surface - manage_harvest supports cart but action-catalog.ts never lists it, so nothing shows the wait it removes nor an honest "no measured effect yet" state',
    );
    await expect(office.getByText(/no measured effect yet/i).first()).toBeVisible();
    await expect(office.getByText(/wait removed|removes the wait/i).first()).toBeVisible();
    // H33-R1 (High): cartId is an arbitrary string with no machine check and
    // cartCapacityBu is a caller number; starvationRisk is 1 - capacity/900
    // and is read only by the alert formatter and the invariant, so the cart
    // must be resolved against an owned grain cart and consumed by the
    // scheduler.
    await expect(
      office.getByText(/capacity from the owned cart/i).first(),
    ).toBeVisible();
    await expect(
      office.getByText(/throughput.*(changes|effect)/i).first(),
    ).toBeVisible();
  });

  test('Crew bookings cannot overlap without an explicit conflict warning and a penalty preview.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Capacity per week and the quote table are real today...
    await expect(office.getByText('Quote comparison').first()).toBeVisible();
    await expect(office.getByText('Capacity calendar').first()).toBeVisible();
    // Engine authority (stage 1): the contractor market read is phase-free
    // and read-only, so the quote is available before booking.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const context = await turnContext(page.request, sessionId);
      const market = context.tools?.find(
        (tool) => tool.name === 'get_contractor_market',
      );
      expect(market, 'the contractor market tool is advertised').toBeDefined();
      expect(market?.readOnly, 'the contractor market only reads').toBe(true);
      expect(market?.phase, 'the contractor market works in every phase').toBe(
        '*',
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: capacity is shown per week, but no conflict row names the other booking and no cancellation penalty is previewed - the engine settles the penalty and the desk only carries a standing note',
    );
    const calendar = office.getByRole('region', { name: 'Crew calendar' });
    await expect(calendar).toBeVisible();
    await expect(calendar.getByText(/overlap|conflict/i).first()).toBeVisible();
    await expect(calendar.getByText(/penalty/i).first()).toBeVisible();
    // H33-R1b and H33-R1c (Medium/Low): the custom crew gates creation but
    // adds no scheduler capacity, the same per-acre labour is charged again
    // at completion, and the year-less record blocks or satisfies the next
    // year on the same calendar days.
    await expect(
      calendar.getByText(/prepaid.*completion|charged twice/i).first(),
    ).toBeVisible();
    await expect(calendar.getByText(/year/i).first()).toBeVisible();
  });

  test('Straw fate shows its residue consequence before commit, and says when nutrient or erosion accounting is unavailable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no straw-fate drawer - nothing in src/_astro/src mentions straw fate, so bale/chop/graze, the residue meter and the unavailable-accounting note do not exist',
    );
    const drawer = office.getByRole('region', { name: 'Straw drawer' });
    await expect(drawer).toBeVisible();
    for (const choice of ['Bale', 'Chop', 'Graze']) {
      await expect(drawer.getByRole('radio', { name: choice })).toBeVisible();
    }
    await expect(drawer.getByText(/residue/i).first()).toBeVisible();
    await expect(drawer.getByText(/not yet available|unavailable/i).first()).toBeVisible();
    // H33-R2 (High): the fate is persisted to field.strawFate but no
    // residue, nutrient, erosion, bale or grazing reader consumes it, so
    // bale/chop/graze currently behave identically to doing nothing. The
    // drawer must show the consumed consequence instead.
    await expect(drawer.getByText(/bale exports straw/i).first()).toBeVisible();
    await expect(
      drawer.getByText(/chop returns residue/i).first(),
    ).toBeVisible();
    await expect(
      drawer.getByText(/graze creates a grazing order/i).first(),
    ).toBeVisible();
  });

  test('The harvest ledger reconciles crew, contractor, fuel and wear against the journal.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: no harvest ledger reconciles crew, contractor, fuel, wear, repair and harvested bushels against journal lines - fuel and capacity live in separate cards',
    );
    const ledger = page.getByRole('region', { name: 'Harvest ledger' });
    await expect(ledger).toBeVisible();
    for (const line of ['Crew', 'Contractor', 'Fuel', 'Wear', 'Bushels']) {
      await expect(ledger.getByText(line)).toBeVisible();
    }
    // H33-R1b (Medium): the crew cost is posted at booking and the same
    // per-acre hand-harvest labour is posted again at completion with no
    // dedup key, so one crew is paid twice.
    await expect(ledger.getByText(/charged twice|prepaid/i).first()).toBeVisible();
  });

  test('No raw tool name, engine id or JSON appears on the board, the calendar or a booking dialog; fields, carts and crews are shown by name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByLabel('Search field records')).toBeVisible();
    test.fail(
      true,
      'gap: the Field desk lists raw record ids in the open (mono ids in the field records), with no board or booking dialog to name things instead',
    );
    await noEngineIds(page);
  });

  test('Every number in a booking dialog is bounded and unit-labelled (days, acres, $), and the fixed crew price is visually separated from fuel and wear.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The quote table already prices by acre in dollars...
    await expect(office.getByText('Quote comparison').first()).toBeVisible();
    const rate = office.getByText(/\/acre/i).first();
    if (await rate.isVisible().catch(() => false)) {
      await expect(rate).toBeVisible();
    }
    test.fail(
      true,
      'gap: no crew booking dialog exists, so its numbers cannot be bounded and unit-labelled, and no fixed price is separated from fuel and wear - the preview only says "estimate only"',
    );
    const dialog = office.getByRole('region', { name: 'Crew booking dialog' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/fixed (crew )?price/i)).toBeVisible();
    await expect(dialog.getByText(/fuel/i)).toBeVisible();
    await expect(dialog.getByText(/wear/i)).toBeVisible();
    await expect(dialog.getByText(/not included/i)).toBeVisible();
    // Engine authority (stage 3): contractor days are a whole number from 1
    // to the horizon (default 1), and cancellation forfeits 25%.
    await expect(dialog.getByText(/1 to 365 days/i)).toBeVisible();
    await expect(dialog.getByText(/25%/)).toBeVisible();
  });

  test('The current cart and crew state sits next to the choice, and an "alert only" badge is never rendered as a measured percentage.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no cart or crew choice exists, and no "alert only" badge distinguishes an unmeasured starvation risk from a percentage',
    );
    await expect(office.getByText(/alert only/i).first()).toBeVisible();
    await expect(office.getByText(/no measured effect yet/i).first()).toBeVisible();
    // H33-R1 (High): the starvation risk is computed from the capacity the
    // caller typed (1 - capacity/900), so it must be labelled as
    // caller-authored, never as a measured percentage.
    await expect(
      office.getByText(/capacity you entered|caller-authored capacity/i).first(),
    ).toBeVisible();
  });

  test('A booking ends in an in-dialog receipt, and a test names it: booking an overlapping window is refused with the conflicting booking named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quote comparison').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no crew booking or overlap refusal naming the conflicting booking, and no in-dialog receipt - the existing wizard is a form with no receipt stage',
    );
    await expect(office.getByText(/conflicting booking|already booked/i).first()).toBeVisible();
    await expect(office.getByRole('region', { name: 'Booking receipt' })).toBeVisible();
    // Engine authority (stage 3): regional capacity is physical and
    // reputation adjusts priority only; a caller offer price never allocates.
    await expect(office.getByText(/regional capacity/i).first()).toBeVisible();
    await expect(
      office.getByText(/offer price.*(ignored|not used)/i).first(),
    ).toBeVisible();
  });
});

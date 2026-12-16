import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Breeding and genetics farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Cattle card and a Genetics screen with
 * Herd, Mating plan, Breeding, Protocols, Ledger and Cull tabs; a sire/dam
 * comparison card; a pregnancy timeline; suggestion cards ("Bull 12 improves
 * growth +3.2 with 1.8% inbreeding"); journal lines and inbox results.
 *
 * Analysis (Partially supported): the herd page has a Breeding tab with a
 * reproduction timeline, calving countdown and lifecycle rows, and the Manual
 * browser exposes breed, pregnancy check, sync protocol and embryo transfer;
 * but there is no Genetics screen, no EPD or inbreeding display, no mating plan
 * with an over-ceiling rejection, no protocol cards or paged ledger, and no
 * genetics premium on a cull.
 *
 * Results (prompt_results/agent-readiness-v6/breeding-genetics-farmer):
 * partially ready; breeding, gestation, calving, pregnancy checks, sync
 * protocols, embryo transfer, genetics status and the sale gate are all
 * registered and wired to real engine paths, and Night advances gestation and
 * resolves timed AI - findings 0 critical, 2 high, 6 medium, 4 low: the
 * embryo-donor stamp is never cleared (F-BG-09), the breed provider schema
 * cannot express AI method, sire, semen or heat detection (F-BG-04), timed AI
 * drops the chosen sire/semen and charges no straw or tank use (F-BG-05), the
 * genetics premium applies only at auction (F-BG-07), the ledger cap prunes
 * active ancestors (F-BG-08), embryo transfer skips breeding readiness
 * (F-BG-10) and pair inbreeding precedence is wrong (F-BG-01); economics not
 * established - one generation fits in 365 days.
 */
const prompt = loadPrompt('scenario-prompts/47-breeding-genetics-farmer.md');

/** The Animals desk with the first herd's Breeding tab open. */
async function breedingPage(page: import('@playwright/test').Page) {
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Herd board')).toBeVisible();
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  await office.getByRole('tab', { name: 'Breeding' }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A pairing shows both index and inbreeding, and an over-ceiling pairing is rejected with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no mating plan, so no pairing is shown with an index or an inbreeding value and none can be rejected against a ceiling - the ceiling check exists only in the engine',
    );
    const plan = office.getByRole('region', { name: 'Mating plan' });
    await expect(plan).toBeVisible();
    await expect(plan.getByText(/index/i).first()).toBeVisible();
    await expect(plan.getByText(/inbreeding/i).first()).toBeVisible();
    await expect(plan.getByText(/over the .* ceiling/i).first()).toBeVisible();
    // Engine authority (stage 2): the default ceiling is 6.25%, a pairing at
    // or above it is rejected, and F-BG-01 requires the pair estimate first.
    await expect(plan.getByText(/6.25%/).first()).toBeVisible();
    await expect(plan.getByText(/pair estimate first/i).first()).toBeVisible();
  });

  test('The breeding window and gestation are visible with units.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await breedingPage(page);
    // The reproduction timeline and lifecycle rows are real...
    await expect(
      office.getByRole('region', { name: 'Reproduction timeline' }),
    ).toBeVisible();
    await expect(office.getByRole('region', { name: 'Lifecycle' })).toBeVisible();
    test.fail(
      true,
      'gap: the herd page has a reproduction timeline, but no breeding window or gestation length with its day units is shown',
    );
    await expect(office.getByText(/gestation/i)).toBeVisible();
    await expect(office.getByText(/breeding window/i)).toBeVisible();
    // Engine authority (stage 3): cow 450 d / 283 gestation, ewe 240/147,
    // doe 240/150, sow 240/114.
    await expect(office.getByText(/283 days/).first()).toBeVisible();
    await expect(office.getByText(/450 days/).first()).toBeVisible();
  });

  test('A sync protocol shows its schedule, cost and pending AI date.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Protocols tab or protocol card - no schedule, cost or pending timed-AI date is displayed, though sync-protocol is a catalog action',
    );
    await expect(office.getByRole('tab', { name: 'Protocols' })).toBeVisible();
    // Engine authority (stage 4): ovsynch is 10 days at 32,000c, presynch 14 at
    // 26,000c and co-synch 7 at 38,000c; F-BG-05 keeps the chosen sire/semen,
    // and F-BG-11 states the real AI due date.
    await expect(office.getByText(/32,000/).first()).toBeVisible();
    await expect(office.getByText(/10 days/).first()).toBeVisible();
    await expect(office.getByText(/keeps the chosen sire/i).first()).toBeVisible();
  });

  test('An embryo transfer records donor and recipient and stamps the donor genetics.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no embryo-transfer record exists on the desk; donor and recipient genetics are never recorded or stamped, though embryo-transfer is a catalog action',
    );
    await expect(
      office.getByRole('region', { name: 'Embryo transfer' }),
    ).toBeVisible();
    await expect(office.getByText(/embryo transfer/i)).toBeVisible();
    // Engine authority (stage 4): the transfer costs 250,000c at a 50% success
    // draw; F-BG-09 clears the donor stamp at calving, F-BG-10 applies breeding
    // readiness, and F-BG-13 averages the donor EPDs instead of summing them.
    await expect(office.getByText(/250,000/).first()).toBeVisible();
    await expect(office.getByText(/50%/).first()).toBeVisible();
    await expect(office.getByText(/stamp is cleared/i).first()).toBeVisible();
    await expect(office.getByText(/breeding readiness/i).first()).toBeVisible();
    await expect(office.getByText(/mean EPD/i).first()).toBeVisible();
  });

  test('The genetics ledger is paged, capped and free of duplicates.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no genetics ledger at all - the History tab is a linked-record list with no paging, no cap indicator and no cursor to keep stable',
    );
    await expect(office.getByText(/genetics ledger/i)).toBeVisible();
    // Engine authority (stage 6): the ledger cap is 400 and pruning prefers
    // dead records; F-BG-08 pins ancestors referenced by active animals.
    await expect(office.getByText(/400/).first()).toBeVisible();
    await expect(office.getByText(/ancestors pinned/i).first()).toBeVisible();
  });

  test('A cull shows the state-derived value and the outlet gate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    await office.getByRole('button', { name: /Open herd page for/ }).first().click();
    await office.getByRole('tab', { name: 'Sell' }).click();
    // The ordered sale gate is real...
    await expect(office.getByRole('region', { name: 'Sale gate' }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no genetics premium or discount on a cull, and no cull tab - a cull quote only appears as a linked record row when one exists',
    );
    await expect(office.getByRole('region', { name: 'Cull list' })).toBeVisible();
    await expect(office.getByText(/premium|discount/i).first()).toBeVisible();
    // F-BG-07 (Medium): the genetics premium applies only at auction, while
    // the welfare premium applies only at direct sale - one shared quote
    // helper must serve sell, auction and processing.
    await expect(office.getByText(/same premium at every outlet/i).first()).toBeVisible();
  });

  test('The recap separates one-year economics from multi-year genetic potential.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no genetics recap exists - the season recap has no genetic-gain line, one-year or multi-year',
    );
    await expect(office.getByText(/multi-year/i)).toBeVisible();
    // Gestation plus age at first breeding limits a season to at most one
    // generation, so the recap must say the 365-day limit plainly.
    await expect(office.getByText(/365-day limit/i).first()).toBeVisible();
  });

  test("Sire, dam, protocol and semen are pickers from the herd's own lists; no raw animal id or tool name appears on the Genetics screen.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    // The herd board addresses the herd by raw id ("Herd H-001").
    await expect(office.getByRole('group', { name: /^Herd H-\d+$/ })).toBeVisible();
    // Engine authority (stage 1): get_genetics is phase-free and read-only.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const context = await turnContext(page.request, sessionId);
      const genetics = context.tools?.find(
        (tool) => tool.name === 'get_genetics',
      );
      expect(genetics, 'the genetics read is advertised').toBeDefined();
      expect(genetics?.readOnly, 'the genetics read only reads').toBe(true);
      expect(genetics?.phase, 'the genetics read works in every phase').toBe('*');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no Genetics screen, and herd records are addressed by raw engine id (H-001) rather than a labelled sire/dam/semen picker',
    );
    await expect(office.getByRole('combobox', { name: /sire/i })).toBeVisible();
    // F-BG-04 (High): the provider schema for breed must express AI method,
    // sire, semen and heat detection.
    await expect(office.getByText(/breed method.*sire.*semen/i).first()).toBeVisible();
  });

  test('Index weights are bounded, unit-labelled and defaulted, and their sum is visible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no selection-index control with bounded, labelled weights or a visible sum',
    );
    await expect(
      office.getByRole('slider', { name: /index weight/i }),
    ).toBeVisible();
    await expect(office.getByText(/100%/)).toBeVisible();
  });

  test('A pairing shows index and inbreeding together, and an over-ceiling pairing is disabled with the ceiling, the value in words and alternative sires.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no pairing row exists, so the ceiling, the value in words and the alternative sires are never shown',
    );
    await expect(office.getByText(/over the \d+% ceiling/i)).toBeVisible();
    await expect(office.getByText(/alternative sire/i)).toBeVisible();
  });

  test('The ledger states rows shown out of total and keeps a stable cursor across pages.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no paged ledger, so no "showing N of M animals" line and no cursor exists',
    );
    await expect(office.getByText(/showing \d+ of \d+ animals/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names that a conception is shown as a probability, not a birth.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    test.fail(
      true,
      'gap: no conception event is shown at all, so its probability wording cannot be named - lifecycle stages distinguish states but no dialog shows a conception band',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/conception.*probab|probab.*conception/i),
    ).toBeVisible();
  });
});

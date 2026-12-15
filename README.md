This data is published by The AutoErase™ Campaign under the Creative Commons Attribution 4.0 International licence (CC BY 4.0). You may reuse it, including commercially, if you credit: "Source: The AutoErase™ Campaign, autoerase.org". #AutoErase™ is a trademark of Charles Belk; the licence covers the data only, not the name or logo, and reuse does not imply endorsement. Laws change: each row carries the date it was checked; autoerase.org is the current source. General information, not legal advice.

# #AutoErase 50-state and D.C. arrest-record law data

Open data from [autoerase.org](https://autoerase.org/states/): what each of the 50 states and Washington, D.C. does with an arrest that did not end in a conviction. Every field is copied from the words the site publishes on its state pages (https://autoerase.org/states/<state>/). Nothing here is new legal text, and nothing here is legal advice. General information only.

**No visitor data of any kind is included.**

The full licence text is in the `LICENSE` file.

## What is in this package

| File | What it is |
|---|---|
| `data/states.json` | One record per state and D.C. (51): code, name, group and its label, whether it clears some arrest records automatically, the law cited, the summary published on the state page, how each kind of ending is handled (with official source links and read dates), the AutoErase™ Seal and its 7 points, and the checked date. |
| `data/states.csv` | The same, flat: one row per state, 51 rows. Per-ending detail is joined with " | ". |
| `data/standard.json` | The #AutoErase™ Standard and AutoErase™ Seal rules, as published. |
| `data/test-questions.json` | Questions the campaign wrote to test the site's AI answers (no visitor questions). |
| `build.mjs` | Regenerates everything from a copy of the site repo: `node build.mjs <path-to-site-repo> [ref]`. |

Built from site repo commit `b5d89572`. Each record carries its own checked date (field `checked`). The Standard's next yearly review: 2027-07-01.

## The groups

Each state has two group labels. The **U.S. count** is the group used for the count and the map; the **process group** says what a person has to do.

U.S. count (field `us_count_category`): 30 entries clear some arrest records automatically (the 29 states plus D.C.), 7 are footnoted and not counted, 14 have no automatic route. D.C. is shown with the states that clear some arrest records automatically but is not counted in the 29. Seven narrow-route states (AK, IA, IL, NM, OR, SD, TN) are in process group I but footnoted and not counted; their page badge says what the person does (field `group_badge`).

Process groups (fields `group`, `group_label`, `group_meaning`):

- **Group I, "Clears some arrest records automatically".** Some arrests that do not end in a conviction are cleared with nothing for you to file.
- **Group II, "Agency-started or coming soon".** Clearing is started by an agency (police, prosecutor or court), or an automatic law has passed but is not running yet.
- **Group III, "Only if you apply".** You have to apply. If you meet the law's conditions, the state must grant it.
- **Group IV, "A judge decides".** You have to ask the court, and a judge decides.

## Definitions as published on autoerase.org on December 3, 2026

Copied word for word. Sources are named under each one. The English wording of items 1 to 6 was checked and is identical at the end of December 3, 2026 (site commit 1294ac61) and in the commit this package was built from.

**1. The Mission of The AutoErase™ Campaign** (`data/standard.json`, text.mission.en)

> When an arrest ends without a conviction, the law itself should erase it: every record of it expunged or destroyed, everywhere, on a set timetable, without the person having to file, apply, pay or ask, and without waiting on anyone to choose to act. Only nameless statistics remain.

**2. What "clears some arrest records automatically" means** (the /states/ page; `data/standard.json`, text.mapline.en)

> On this page, a state 'clears some arrest records automatically' when its law clears at least one kind of arrest that ended without a conviction, with nothing for the person to file, apply for, pay or ask, and without waiting for an official to choose to act.

The map wording of the same sentence (`data/standard.json`, text.mapline.en) reads: "On this map, a state 'clears some arrest records automatically' when its law clears at least one kind of arrest that ended without a conviction, with nothing for the person to file, apply for, pay or ask, and without waiting for an official to choose to act."

**3. The footnote on the launch release and site text** (`data/pagetext.txt`; the "(Updated December 3, 2026.)" footnote)

> A state clears some arrest records automatically when its law clears at least one kind of arrest that ended without a conviction, with nothing for the person to file, apply for, pay or ask, and without waiting for an official to choose to act. Each state’s page says which endings clear, and shows its AutoErase™ Seal and score against the 7 points of the #AutoErase™ Standard. (Updated December 3, 2026.)

**4. How a state is counted** (home page map note, index.html)

> A state counts when at least one of these endings clears that way, for ordinary charges: wrong person (mistaken identity), released with no charges, the grand jury did not charge, charges dropped by the prosecutor, charges dismissed by the court, or found not guilty. Diversion is never counted. A rule for one kind of charge only is footnoted, not counted (Alaska, Illinois, Iowa, New Mexico, Oregon, South Dakota and Tennessee; tap a state to see why). Each state's page says which endings clear.

**5. The three U.S. count groups** (/states/ page)

- **Clears some arrest records automatically (29, plus D.C.).** For at least one ending, the law clears the record with nothing for the person to do.
- **Limited rule, not counted (7).** A rule covers only one kind of case, or works only if an official chooses to act. Each page says why.
- **No automatic route (14).** The person must apply or petition.

**6. The #AutoErase™ Standard** (`data/standard.json`, text; shown on /about#standard and on every state page)

A state meets the #AutoErase™ Standard when its law:

1. **Automatic**: clears the record with nothing for the person to file, apply for, pay or ask;
2. **Every outcome**: covers every arrest that ends without a conviction: wrong person, never charged, charges dropped or dismissed, and found not guilty;
3. **On time**: clears it within 60 days, and never later than 180 days;
4. **Every record**: reaches court, police and state records, and tells the FBI;
5. **Erased**: expunges or destroys the record, not just seals it;
6. **No one in the way**: needs no official to choose to act; a prosecutor may object only for a reason the law names, decided by a court;
7. **Right to deny**: lets the person lawfully say the arrest never happened.

**The AutoErase™ Seal:**

- Platinum Seal, certified by The AutoErase™ Campaign: meets all 7.
- Gold Seal: meets rules 1, 2 and 3, plus at least 2 of rules 4 to 7.
- Silver Seal: meets rule 1, plus at least 2 of the others.
- Bronze Seal: clears some non-conviction arrests automatically, but not all of them.
- No Seal (Petition-Only): the person has to file, apply, pay or ask. This sits below the scale and isn't a tier.

## How to cite

Cite the state page for a single state, for example "Florida: is an arrest record cleared automatically? #AutoErase, https://autoerase.org/states/florida/, accessed <date>". For the whole data set:

> The AutoErase™ Campaign. *#AutoErase 50-state and D.C. arrest-record law data*, version 2026-12-15. autoerase.org. Built from the autoerase.org state pages, site repo commit b5d89572.

Each record has its own `checked` date and `checked_source`. Please quote that date when you use a state's row, because laws change.

## Notes

- The Seal for a state is shown only where the site has checked that state against the 7 points; otherwise the record says "Not yet checked against the #AutoErase™ Standard".
- "Checked by the #AutoErase™ AI reviewer": the site says no lawyer has reviewed those rows yet.
- Test questions: only questions written by the campaign and its test scripts. Test answers and run results are not included.
- No visitor data of any kind is included.

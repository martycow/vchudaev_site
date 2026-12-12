---
category: product
owner: marty
created_at: 2026-12-12
last_verified: 2026-12-12
source_of_truth: what was wrong on vchudaev.dev on 2026-12-12, what to improve, which screenshots and photos are missing, and what was fixed the same day
guard: none
---

# Site audit, 2026-12-12

Checked: the live site (`/`, `/story/`, `/archive/`, `/uses/`, the three `/ru/` pages, `sitemap.xml`, `robots.txt`),
`src/content.toml`, the page files, the fact cards in `vchudaev_journey` and the five resumes.
Method: full-page screenshots at 1440 px, page text, meta tags, image sizes of every file the site uses.
Not checked: a real phone (the headless browser could not make a true 390 px window), Lighthouse scores, dark and light mode side by side.

## 1. Fixed today

| # | Problem | Fix | Where |
|---|---|---|---|
| 1 | Pantheon said "I ... migrated player data". The card `note-never-claim` forbids this: the database owner ran the migration | "I designed SQL schemas and the player-data migration ..." | `content.toml`, `games[id=pantheon].bullets[2]` |
| 2 | Uses: the Raspberry Pi line stood alone under the desk photo, cut off from its list | The line is back in the Computers list (English and Russian) | `uses.md`, `ru/uses.md` |
| 3 | Dashboard could not edit page texts, Russian pages, or add, move and remove list items | Added (see section 6) | `vchudaev_dashboard` |
| 4 | Dashboard collapsed a multi-line list in `content.toml` into one line after any edit | Lists of sentences stay one per line | `vchudaev_dashboard` |
| 5 | Seven facts were on the site but not in the fact cards | Cards added or updated (see section 5) | `vchudaev_journey` |

Both site fixes are on the branch `claude/site-audit-fixes`. Nothing is on `main` yet.

## 2. Problems that need a decision from Marty

1. **Role wording.** The page title says "Gameplay Engineer". The line above the headline, each game card and the JSON-LD say "Unity Gameplay Engineer". The resume says "Gameplay Engineer (Unity, C#; learning Unreal Engine 5 and C++)". Pick one for the site. Path: `site.role` and `games[*].role`.
2. **One resume on the site, five in the repo.** The site links only the Gameplay PDF. Tools, Software, Firmware and Video exist. Either keep one (simple) or add a small "Other resumes" list in Contact.
3. **The Contact label of the PDF** reads "Gameplay Engineer (Unity; learning Unreal)". It comes from the README of the resume repo. "Learning Unreal" in the contact block draws the eye to a gap.
4. **Hidden projects.** Adaptaudio and Cowtext are in `content.toml` with `enabled = false` and no status. Give each a status and a stack, or delete them.
5. **Russian pages have no home.** `/ru/story/`, `/ru/archive/`, `/ru/uses/` exist; `/ru/` answers 403. Either add a Russian home page or leave Russian as page translations only and make `/ru/` redirect to `/`.

## 3. What is wrong or weak

### Content

1. **The same three links three times.** My Story, Archive and Uses are under the hero buttons, again in About, again in the footer. Keep the hero and the footer; drop the About copy.
2. **Dragon Game is thin.** Two bullets, three small pictures and a wide empty area on desktop. The second bullet is about a different project ("Separate live game at Ciprosoft"). Either move the lead work to its own short entry or fold Dragon Game into one row.
3. **Figures repeat the resume.** "150–200 NPCs" and "≈50% less memory" are in the figures row, in the game cards and in the engineering notes: three times on one page. Figures could say something the cards do not (for example the platforms: PC, iOS, Android).
4. **`about = ""` on all four games.** The schema has a field for one line about the game itself. A recruiter who does not know Pantheon or Block City Wars 2 gets no description of the game.
5. **Engineering notes have no pictures.** Seven notes, all text. The knockback note talks about a timeline drawing, and the drawing is not shown.
6. **No case-study pages.** `games[*].page` exists in the code and is not used. The notes are a good start, but there is no page where one problem is told from start to end with pictures.
7. **Cedar Clerk** shows a sign-in screen. It is the least interesting screen of the product. The folder has `Posts Manager.png`, `Blog Post.png` and `New Project.png`.
8. **Story page.** Strong text. Two things: the Battle City picture is very tall on desktop (it takes a whole screen), and the "Moving to the U.S." section has no picture at all.
9. **Uses** lists no editor or IDE, no terminal and no design tools. The card `uses-software` still has this as a TODO.

### Design and layout

1. **Content pages use half the width on desktop.** Story, Archive and Uses keep the text in a column about 720 px wide on the left; the right half of a 1440 px screen is empty.
2. **Game cards differ in size.** Pantheon and Combat Quest have a large cover on the left; Block City Wars 2 and Dragon Game have a smaller cover on the right with tiny thumbnails (about 70 px). The alternation is intended, the size difference is not.
3. **Combat Quest cover.** A 591×1280 portrait screenshot is cropped to a landscape frame and scaled up. It is blurry.
4. **No 404 page.** A wrong address shows the bare nginx page.

### Technical and SEO

1. `og:image` is the Pantheon screenshot. A link preview in LinkedIn or Telegram shows a game, not the person or the name. A 1200×630 card with the name, the role and a portrait would work better.
2. `og:url` is `https://vchudaev.dev` and the canonical is `https://vchudaev.dev/`. Make them the same.
3. The home page has no `hreflang`; the content pages have it. Correct while there is no Russian home.
4. `/resume/` answers 403. Harmless, but a small index or a redirect to the PDF is cleaner.
5. JSON-LD has `Person` only. `knowsAbout` and `alumniOf` could be added from the cards.
6. YouTube is shown as a link card, not as an embedded player. This is correct for the strict Content-Security-Policy; it only means a video never plays on the site itself.

## 4. Missing screenshots and photos

Sizes are of the files in `vchudaev_resume/Showcase`. The gallery shows pictures up to 1400 px wide.

| # | Needed | Why | Now |
|---|---|---|---|
| 1 | **Combat Quest, landscape or full-resolution gameplay** | It is the cover and the hero background | `Gameplay.jpg`, `NPC.jpg`: 591×1280 |
| 2 | **Pantheon mail window, full frame** | The note "In-game mail from the database to the UI" has no picture; the gallery one is small | `Mail System.png`: 729×781 |
| 3 | **Pantheon climbing: ladder, slope, ledge, full frame** | Traversal is one of two lead bullets | `Climbing Ladder.png`: 664×555 |
| 4 | **Pantheon ability loadouts** | Used in the gallery | `Abilities Loadouts.png`: 594×247 |
| 5 | **Pantheon pets with gear** | Used in the gallery | `Pets Equipment Rendering.png`: 704×646 |
| 6 | **Knockback: the client-server timeline drawing** | The note is about this drawing. A redrawn clean version is fine | none |
| 7 | **Combat Quest memory: profiler before and after** | The 4 GB to 2 GB note has no evidence picture | none |
| 8 | **Combat Quest offers: an offer window and the shop page** | The "tripled revenue" note has no picture | `VIP.PNG`, `Battle Pass.PNG` exist and are not used in the note |
| 9 | **Block City Wars 2: wanted level with stars, a gang or a boss** | "City AI" is the lead bullet; the gallery shows only crowds | none |
| 10 | **Block City Wars 2 Arsenal and Garage window** | The note "A shop menu that never hitches" has no picture | `Armory.PNG`, `Garage.PNG` exist and are not used |
| 11 | **Cedar Station: Russell in the game, in a scene** | The featured project shows only the main menu | `photos/2026-russell-unity.jpg` exists on the Story page |
| 12 | **Cedar Station: a short clip or GIF of Russell walking** | Movement is the pitch ("how characters move") | none; the site build has no video support yet |
| 13 | **Cedar Clerk: the editor or the posts manager** | Replaces the sign-in screen | in the folder, not used |
| 14 | **Photo for "Moving to the U.S."** (Portland, a radio tower, the first desk) | The only Story section with no picture | none |
| 15 | **Link preview card 1200×630** | For `og:image` | none |
| 16 | **Sharper Raspberry Pi photo** | The one on Uses is soft | `raspberry-pi-server.jpg`: 1024×768 |

Items 8, 10, 11 and 13 need no new shot: the files exist and only have to be named in `content.toml`.
They were not changed today, because which picture represents a project is Marty's choice.

Rule check: no political or civic photos are on the site. `~/Desktop/Pics/story_assets` holds several (rallies, marches, observers); they must stay out of `src/assets/photos`.

## 5. Fact cards: what was synced

| Card | Change |
|---|---|
| `uses-software` | Filled from the Uses page; the open TODO list is kept |
| `story-nintendo-fan-...` | StreetPass meetups and the 2014 photo with Alexey Pajitnov |
| `project-cedar-station` | Own dependency injection, saves, input, player controller, adaptive audio, the main menu |
| `project-vchudaev-dev-and-the-vchudaev-dashboard` | New: the site, the hosting and the Dashboard as one project |
| `preference-what-i-enjoy-building-...` | New: the seven interests of the About section |
| `note-site-and-resume-content-rules` | New: the content rules, so the AI engine sees them in every prompt |
| `project-adaptaudio-...` | New, marked "status to confirm" |

The cards were made from the full story on 2026-12-10, so the rest was already in line.

## 6. Dashboard: what it can do now

| Task | Where in the app | MCP tool |
|---|---|---|
| Change any value of `content.toml` | Site, pick a section | `site_set` |
| Add, move up or down, remove an item of a list (games, notes, projects, figures, ...) | Site, open an item: Up, Down, Remove; "Add an item" under the list | `site_insert`, `site_move`, `site_remove` |
| Edit a page text in English or Russian | Site, "Page texts" | `site_get_page`, `site_set_page` with `lang` |
| Check and build the site | Site, Check and Check + build | `site_check` |
| Compose a resume for a position | Compose, pick one of five resumes | `compose` |
| Make a resume for one vacancy | Compose, switch "For a vacancy" on; or Applications, open a row, "Resume for this vacancy" | `tailor_resume`, `list_tailored_resumes` |
| Publish | Publish | `publish` |

A resume for a vacancy never replaces the base resume. It is saved in the private repo as
`vchudaev_journey/Tailored/<Company> - <Role>/Resume_<Company>_<Role>.md` with a PDF, a DOCX and the posting text.

Still missing in the Dashboard:

1. A picture chooser. An image path is typed by hand today.
2. A preview of the page next to the editor.
3. Creating a new page and a new position (a new compose target) from the Site and Compose screens. Both work through MCP and Settings, Targets.
4. Adding a key that an item does not have yet (for example `about` on a game that has none). A new item copies the keys of its neighbour, so this matters only for old items.

## 7. Suggested order of work

1. Decide the five questions of section 2.
2. Name the existing pictures for items 8, 10, 11 and 13 of section 4. Ten minutes in the Dashboard.
3. Shoot items 1 to 5 (Pantheon and Combat Quest at full resolution).
4. Write one case-study page (the city AI of Block City Wars 2 has the most material) and link it with `games[id=bcw].page`.
5. Layout: content page width, even game cards, a 404 page, the link preview card.

---
category: product
owner: marty
created_at: 2026-12-06
last_verified: 2026-12-06
source_of_truth: which pages and sections the site has, what each one says, and where its content comes from
guard: none
---

# Content outline

Step 1 of the site plan: decide **what** is on the site before the redesign decides **how** it looks.
Rule: facts live in `vchudaev_resume` (source of truth). `src/content.toml` only picks and orders them.

## Name

| Where                             | Text                           |
|-----------------------------------|--------------------------------|
| Site header, nav, greeting        | **Slava Chudaev**              |
| `<title>`, meta, résumé, LinkedIn | **Viacheslav (Slava) Chudaev** |

Reason: "Slava" is easy to say. The full name is unique and makes search find the site.

## Site map

| #  | Page / section                       | Status              | Content source                                                     |
|----|--------------------------------------|---------------------|--------------------------------------------------------------------|
| 1  | Hero + about (photo, pitch, figures) | exists, needs photo | résumé `.md` SUMMARY, `content.toml` `[[figures]]`, photo (step 2) |
| 2  | **Work Experience**: shipped games   | exists (game shelf) | `content.toml` `[[games]]` + résumé bullets + `Showcase/`          |
| 3  | Tools for designers                  | exists              | `content.toml` `[[tools]]`                                         |
| 4  | **My Projects** (personal, Moo.exe)  | exists              | `content.toml` `[[projects]]`                                      |
| 5  | **My Skills**                        | exists              | résumé README "Skills" table                                       |
| 6  | Career path (timeline)               | exists              | résumé README "Experience" table                                   |
| 7  | **My Story**                         | new                 | new file `Story.md` in the résumé repo                             |
| 8  | Contact                              | exists              | résumé README "Contact Info"                                       |
| 9  | `/archive`: first projects           | new page            | new folder `Showcase/Archive/` + `Archive.md`                      |
| 10 | `/uses`: software, hardware, OS      | new page            | new file `Uses.md` in the résumé repo                              |
| 11 | Easter egg                           | new                 | site repo only (`app.js`)                                          |

## Decisions

1. **Video directing, camera, editing, Mingout (20+ extras).** Goes into My Story as leadership and production experience. No separate section, so the page stays focused on engineering.
2. **Software and hardware.** Full lists go on `/uses`. The home page keeps only the engineering stack in My Skills.
3. **Old Flash projects** (The Lord of the Car, Battle City). Own page `/archive`, linked from My Story and the footer. Not on the home page.
4. **Easter egg.** One small, optional, never blocks content. Idea: the Konami code (↑↑↓↓←→←→BA) starts a tiny game mode. Choose in step 3.
5. **Tone.** Copy stays plain and professional. Humor only in the easter egg and small details.

## What Marty needs to give (facts only, any language, short)

### My Story (5 to 8 short points)
1. How you started programming (age, first language, first project).
2. Flash years: The Lord of the Car, Battle City, others.
3. Video work: what, when, which projects, Mingout role.
4. MZTA path: firmware → Angular → Unity (already known).
5. Move to the U.S. (2024–2025), Portland.
6. What you want next.

### Archive (per project)
Title, year, tool (Flash / ActionScript version), 1 line of what it was, screenshots or video if they survive.

### Uses
1. Software you use every day (IDE, engines, DCC, design, productivity).
2. Hardware: Mac Mini, Asus ROG Strix G16, Raspberry Pi 4, camera, other.
3. OS on each device.

## Next steps

1. Marty answers the "What Marty needs to give" lists.
2. Claude writes `Story.md`, `Archive.md`, `Uses.md` in the resume repo from those answers.
3. Step 2 (assets) and step 3 (redesign) use this outline.

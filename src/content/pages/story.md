---
title: My Story
description: From school games and a Half-Life machinima to meter firmware, live mobile games, a PC MMORPG and my own indie game.
---

## Games since school

I started making games at school. The first one, in GameMaker 6, was about a milk truck: a classmate drew it, and I wrote the logic to drive it through a maze and collect bottles. The prize at the end was a teddy bear, because that was one of the default sprites.

Then I found Blitz3D. I couldn't really program yet, so I copied code and hoped it would run. The game was called "The Lord of the Car", because my English was bad and it sounded cool. Two screenshots and the code survived:

```
Graphics3D 1024,860,32,2
AppTitle "The lord of the car"

;derevia (trees)
For i=1 To 150
Obj=LoadMesh("models\derevo.b3d")
PositionEntity Obj,Rnd(-10000,10000),0,Rnd(-10000,10000)
Next
```

![The Lord of the Car in Blitz3D: a terrain, trees and cubes to collect, with the code on the left](photos/lord-of-the-car.jpg)
![An even earlier Blitz3D test: a cube and a sphere on a grass plane](photos/blitz3d-first-test.jpg)

At the end of 9th grade my final exam was a game: a Flash remake of Battle City that I made in ActionScript 2 with my classmate Pasha, who drew the sprites. It had six levels stored in XML, a built-in level editor, music, sound effects and two kinds of enemies. Their "AI" was if/else: hit a wall, turn around. It was my first crunch, and I got a 4 out of 5.

![My Battle City remake in Flash, 2010: enemy spawns, brick, water, forest, ice and the base star](photos/2010-battle-city-level.png)

## Directing a machinima at 15

I loved Garry's Mod and Half-Life. At 14 I learned Faceposer to animate faces and lip-sync, and recorded tutorials about it. Once a regional TV channel even messaged me to discuss ordering lip-sync animation for an episode of one of their shows, though in the end it fell through. At 15 my friend and I co-directed a feature-length Half-Life machinima called "Mingout". We had a 28-scene plan and scripts. I shot everything in the game, edited it in After Effects and finished it in Sony Vegas. We got about 40 minutes of near-final footage with around 20 extras, all fifteen years old, on a server that kept threatening to crash.

![With my first camcorder, 2008](photos/2008-camcorder.jpg)
![Mingout test scene: a character title card](photos/2010-mingout-title.jpg)
![Lip-sync I animated in Faceposer](photos/2010-mingout-lipsync.jpg)

I'm also a lifelong Nintendo fan. In Moscow I went to fan meetups run by Nintendo's Russian office, and that community is what pushed me toward making games for a living. We called them StreetPass meetups.

![At a StreetPass meetup of Nintendo fans. I'm on the left](photos/streetpass-meetup.jpg)
![With Alexey Pajitnov, the creator of Tetris, at the official launch of Mario Kart 8 on Wii U in Moscow, 2014](photos/2014-pajitnov.jpg)

## University and first code

I studied Computer Science and Engineering at RTU MIREA from 2012 to 2016: C++, Java, math, electronics and automata theory. For a Java course I built a voice-control app on the Google Speech API. My thesis was a C++/Qt application that parsed binary telemetry from a real CubeSat and showed it as tables and graphs.

## Firmware and industrial software

In my third year I joined MZTA, a Moscow plant that makes SCADA equipment for anything from office buildings to power plants. From 2015 to 2017 I wrote drivers that read heat, water and electricity meters over RS-232, RS-485 and Modbus, and went on site with my manager to install and update the devices.

![The meter test bench I debugged drivers on, 2016](photos/2016-meter-bench.jpg)
![Controllers and an electricity meter, 2017](photos/2017-controller.jpg)
![Debugging the data-acquisition unit](Showcase/2015 - USPD/Debugging USPD.jpg)

After that I worked on a WPF IDE for the plant's controllers and on an Angular web platform for property managers. The older projects are on the [Archive](/archive/) page.

## How Unity started

I first opened Unity in 2015 for a hobby platformer. Around 2018 I also tried Unreal Engine 4 and [made a camera like the one in INSIDE](https://www.youtube.com/watch?v=-ln56fMiRpo) for a game I wanted to call "Through The Pink-Tinted Glasses". That game never got past a set of references.

@[My INSIDE-style camera test in Unreal Engine 4, around 2018](https://www.youtube.com/watch?v=-ln56fMiRpo)

In 2018 the plant wanted one application for PC, browser and phone, with real-time 2D and 3D schematics connected to its devices. I was the only person there who had used Unity, so I proposed it and built the first prototype alone.

The prototype won a Skolkovo innovation grant and became the base of the SuperSCADA product. For it I built graph editors for the IEC 61131-3 controller languages, dockable panels and the UI controls that Unity did not have.

![The function block diagram editor](Showcase/2019 - SuperScada/FBD Editor 1.PNG)
![The ladder diagram editor](Showcase/2019 - SuperScada/LD Editor.PNG)
![My last month at MZTA, June 2020](photos/2020-mzta-building.jpg)

## 2020: moving into games

During the 2020 lockdown I worked on SuperSCADA from my room, prepared for interviews in three directions at once (C#/.NET, Angular and Unity) and played a lot of Animal Crossing. Within weeks I had an offer from ChillBase, and Combat Quest became my first live mobile game. I loved that team, and we still keep in touch.

![ChillGaming holiday party, December 2021](photos/2021-chillgaming-party.jpg)

![Animal Crossing got me through the lockdown, April 2020](photos/2020-animal-crossing.jpg)

## Georgia and Block City Wars 2

In the fall of 2022 I moved to Georgia and kept working remotely. First I led a small prototype team at Ciprosoft, then joined Cubic Games on Block City Wars 2, an open-world mobile game with 50M+ downloads.

There, a colleague and I spent half a year building the single-player NPC system from scratch on ECS: 150 to 200 characters at once, district gangs, a wanted level shown in stars, bosses, pursuit, waypoints and GPS. I also owned the Arsenal and the Garage, the weapon and vehicle shop with upgrades and attachments.

![Summer in Georgia, 2023](photos/2023-georgia-sea.jpg)
![Crowds of NPCs on ECS](Showcase/2023 - Block City Wars 2/Peaceful NPCs crowd.PNG)
![Cubic Games holiday party, December 2023](photos/2023-cubic-games-party.jpg)

## Moving to the U.S.

In the middle of 2024 I left Cubic Games, about a month before the Block City Wars 2 release, to relocate to the United States. Learning how hiring works here took time: the interviews, the scale of companies and the way business is done were all new to me. In September 2025 I returned to game development with Visionary Realms on Pantheon: Rise of the Fallen, working alongside original EverQuest developers on mail, the player market, abilities and climbing. I now live in Portland, Oregon.

## Cedar Station and Russell

Since early 2026 I've been making my own game, Cedar Station. Everything in Portland is new to me, from the opossums I had never heard of in Russia to the red-lit radio towers on the hills, and I want the game to feel that way. It will be cinematic, with scenes that play like a film.

The game is in pre-production: a prototype, a rough GDD and a lot of references and moodboards. On the code side, I wrote my own dependency injection from scratch and laid down a solid base architecture with saves, input and a player controller. I've also started on an adaptive audio system.

![Meeting a young opossum in Portland](photos/opossum-selfie.jpg)

![The main menu: a night forest and a radio tower with a red light](photos/2026-cedar-station-menu.jpg)

The hero is Russell, an opossum who is scared of everything. Drawing is not my strength, but I modeled Russell myself, from scratch, in Blender: low-poly and stylized, rigged with Auto-Rig Pro including a facial rig, and already walking around in Unity. I share progress in my devlog, Dev Dairy Diary, and shoot the footage for it myself.

![Filming for my devlog](photos/devlog-tripod.jpg)
![A frame from my footage](photos/devlog-trail.jpg)
![Another frame from the same shoot](photos/devlog-bridge.jpg)

![An earlier, more cartoonish take on Russell](photos/russell-early-take.jpg)
![Blocking out the body](photos/2026-russell-blockout.jpg)
![Working on the head topology](photos/2026-russell-topology.jpg)
![Russell in Blender](photos/2026-russell-blender.jpg)
![Russell in Unity](photos/2026-russell-unity.jpg)

## Cedar Hub

To work on the game, I built Cedar Hub, a macOS app that keeps every tool I need in one window: a Markdown editor for the design docs, a task board linked to git, moodboards and maps, a media library, AI generation of images, sound and 3D, and control of Unity and Blender over MCP. I designed it and made every decision; Claude Code wrote most of the Rust.

![Writing design docs with AI actions](photos/2026-cedar-hub-editor.png)
![Generating and rating assets](photos/2026-cedar-hub-generate.png)
![Boards that link ideas](photos/2026-cedar-hub-boards.png)

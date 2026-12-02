# Lumen Drift — a salvage run in the drift

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/0xzunid/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/0xzunid/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Lumen Drift** is a complete, original arcade game that runs offline in a
desktop browser from its own static files. You fly the salvage skiff
*Mote* through a drifting asteroid field: blast tumbling shards, dodge
hunter drones and spitter turrets, and sweep up every glowing lumen orb
before it fades. Chain orbs into a combo — the longer the chain, the richer
each orb — and survive wave after wave as the drift gets faster and meaner.

## The game

- **Fly** — WASD / arrows with inertia and a thrust flame; the skiff aims
  where the mouse points.
- **Fire** — hold click to shoot pulse bolts. Kills burst into lumen orbs.
- **Dash** — SPACE (or right-click) for a short burst with brief
  invulnerability. 1.6 s cooldown, shown bottom-left.
- **Combo** — orbs collected within 3 s of each other chain: every 5 orbs
  raises the payout multiplier, up to ×5. Getting hit breaks the chain.
- **Waves** — each wave spawns more hostiles: shards (which split when
  broken), seekers from wave 2 (they hunt you), spitters from wave 3
  (they hold range and shoot plasma). Clearing a wave pays a bonus.
- **Power-ups** — kills sometimes drop a shield (absorbs one hit), an orb
  magnet, or overcharge (triple-shot rapid fire).
- **Lives** — 3 ships, shown top-right. Lose them all and the run is over:
  the game-over screen shows the final score plus kills, orbs, best combo
  and accuracy.
- **Sound** — everything is synthesized WebAudio (zaps, chimes, booms, wave
  horns). M mutes. No audio files, no network, no libraries.

## Controls

| Key | Action |
| --- | ------ |
| WASD / Arrows | Fly |
| Mouse | Aim |
| Click (hold) | Fire pulse bolts |
| Space / Right-click | Dash |
| Enter | Launch · R — fly again after game over |
| P | Pause · M — mute |

## Play it

```sh
node serve.ts
# open http://localhost:8080/game/index.html
```

No network, no accounts, no build step — plain static files and a canvas.

## Files

- `main.ts` — the entry program: copies `game/` + `screenshots/` to the
  output and writes `dossier.json` (Node 22, standard library only).
- `game/index.html` + `game/src/*.js` — the game itself (ES modules):
  config, seeded RNG, synthesized audio, input, world rules, renderer,
  screenshot stager, boot/loop.
- `screenshots/` — four real renders of the game's own code: title over a
  live drifting field, mid-run play, wave 3 in full fight, and game over
  with the final score.
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged.

## License

MIT. See `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=1q7g6m7h&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>

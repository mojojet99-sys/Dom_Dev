# Phase 0: PvP bot plan

Status: revision 5, 26 Dec 2026. Builds on the existing Brute bot. Blocked on joining the friend's server (section 9).

**Goal:** a Minecraft Java 1.21.11 bot that fights at a high level, moves and reacts like a person, and adapts to its
opponent. Kits shape how it moves and fights from the start. The finished bot can be summoned on the server by a
command or automatically.

## Decided so far

| Topic | Decision |
|---|---|
| **Difficulty** | One overall level controls every human-like trait (section 4) |
| **Variation** | Traits drift within the level's range, updated about every 5 ticks |
| **Low health** | Does not cause extra mistakes |
| **Target server** | The friend's Citadelle server, on Paper. Bots are allowed. We develop directly on it |
| **Kits** | Citadelle Kits 41.4: 11 kits. Built in from Phase 2, not added at the end |
| **First kit** | Brute, using the existing bot Flint as the reference |
| **Existing work** | Reuse it, but test each piece first. It was vibe coded and may have faults |
| **LLM** | None. All behaviour is plain code |
| **Final form** | Part of the friend's server: summoned by a command or automatically |
| **Code base** | Mineflayer. Start from the friend's prototype if it holds up, otherwise from our own `bot.js` |

---

## 1. Main design: one loop, every tick

```
 see opponent ─► reaction delay ─► tactics ─► aim, movement, swings
       │                              ▲
       └──► opponent habits ──────────┘
```

Everything runs in plain code on the 50 ms game tick.

**How summoning works (proposed):** the bot stays a separate program that joins like a normal player and waits in the
lobby. The Citadelle plugin adds a summon command that puts it into a match. The steps and alternatives are in
[ChickenHandoff.md](ChickenHandoff.md), section 3.

| | Separate program + plugin command (proposed) | Everything inside a Java plugin |
|---|---|---|
| **Movement and knockback** | Plays by the same rules as a real player | We'd have to imitate a player inside the server |
| **Current code** | Kept | Rewritten in Java |
| **Hosting** | The bot program must run somewhere, ideally on the server's machine | Only the plugin is needed |

## 2. What we build on

### Citadelle's Brute bot, Flint (main reference)
Flint is a practice bot inside the Citadelle plugin. It moves its body from inside the server, so its Kotlin code can't
be copied straight into a bot that joins as a player. We port its decisions and numbers instead.

| Reuse | What it gives us |
|---|---|
| **When to use each ability** | Conditions and distances for hook, axe and screech |
| **Senses** | Limited field of view, hearing, short memory of where a target was |
| **Dodging and feints** | Delayed, sometimes failed dodges; fake steps |
| **Target choice** | Scores for distance, threat, low health and the objective |
| **Spacing** | Holds about 2.35 blocks and strafes for 9–22 ticks |
| **Aim math** | Leading a moving target with hook and axe |

**Checks before reuse.** These come from reading the code, not running it:

| Found in Flint | What we do |
|---|---|
| Speed is set directly, and it stops instantly | Use real key presses and player physics |
| Turns at a fixed rate; sword aim has no error | Use our own aim (section 4) |
| Reaction delay applies only when it picks a new target | Delay everything the bot sees |
| Reads exact enemy health and exact danger zones from the server | Use only what a player can see |
| Strafing almost always alternates left and right, because a random choice rarely takes effect | Write our own strafing |
| Only plays Brute, with one bot per arena | Keep kit choices separate from the shared body |

**How we handle existing code:** take one behaviour at a time, state what it should do, test it in a fight, then keep, fix
or replace it. The same applies to the friend's Mineflayer prototype, which we haven't seen yet.

### Other references
Not included in this repository.

| Repo | Use | License |
|---|---|---|
| [pvp-bot-fabric](https://github.com/Stepan1411/pvp-bot-fabric) (`88c4e03`) | Sprint reset after a hit, if it adds knockback here | Public domain |
| [mindcraft](https://github.com/mindcraft-bots/mindcraft) (`a678dd2`) | Spacing and ledge checks | MIT: keep the notice on copied code |
| [meinbot](https://github.com/Meindo/meinbot) (`9c2bf22`) | Nothing planned | MIT |
| [Minecraft-PVP-bot](https://github.com/GiaoShou66/Minecraft-PVP-bot) (`d09921b`) | Nothing planned | None, so don't copy code |

**Dropped:** crit timing, axe-versus-shield and potion logic. Citadelle disables midair crits and uses its own abilities.

## 3. Dependencies

| Item | Status |
|---|---|
| Node.js 22, Java 21, your 1.21.11 client | Ready |
| `mineflayer` 4.39.1 | Installed; loads with 1.21.11 data |
| Local Paper test server | In `server/`. Can't run the kits, because their source doesn't build on its own; useful for movement tests only |
| Minecraft EULA for the test server | Accepted 26 Dec 2026 |
| Access to the friend's server | **Blocked:** it rejects accounts that aren't logged in to Minecraft (section 9) |

**Known warning:** `npm audit` lists 6 moderate issues from an old `uuid` package inside mineflayer's dependencies. The
offered fix is a forced one that may break things, so it's left alone.

## 4. Skill level and human feel

You choose one level. It sets a range, and every trait stays inside that range:

| Level | Range |
|---|---|
| Beginner | 0–10 |
| Intermediate | 10–40 |
| Advanced | 40–70 |
| Expert | 70–100 |

**How it varies:** about every 5 ticks (0.25 s), each trait moves a small step from its current value and is gently pulled
back to the middle of the range. A fresh random roll each time would look like jitter and average out. Drifting gives
good and bad spells while the overall level stays consistent.

```
 100 ┤ ── top of the Expert range ───────────────────
     │      ╭─╮        ╭──╮
     │  ╭───╯ ╰╮    ╭──╯  ╰─╮        each trait drifts on its own,
     │ ─╯      ╰────╯       ╰──      inside the same range
  70 ┤ ── bottom of the Expert range ────────────────
```

**What each trait controls** (starting guesses, to be tuned by playing):

| Trait | At 0 | At 100 |
|---|---|---|
| **Reaction delay** | about 400 ms | about 150 ms |
| **Aim** | Slow turns, large overshoot and drift | Fast turns, small overshoot |
| **Swing timing** | Often early or late | Close to full charge, never exact every time |
| **Movement** | Long, predictable strafes; clumsy jumps | Short, irregular strafes; well-timed jumps |
| **Mistakes** | Frequent misses and bad spacing | Rare |
| **Abilities** | Poor aim and leading; wasted casts; rarely dodges | Leads targets, chains abilities, dodges most telegraphed ones |

Even at 100 the bot keeps a human reaction delay and some timing error, so nothing is frame-perfect.

**Known problem:** mineflayer's normal turning updates the bot's own direction instantly but tells the server at most about
172° per second. The bot would move one way while appearing to face another, so we need our own aim code, sent every tick.

## 5. The kits

**Rules that change how the bot fights:**
- No midair crits and no fall damage.
- A melee hit only counts above half charge.
- Kits have 75–200 HP, always shown as ten hearts, so the bot must track each kit's real health.
- Statuses such as rooted, stunned and silenced block movement, attacks or casting.
- Slots 1–4 hold weapons and abilities. Slot 5 is the ultimate, which needs 3–6 orbs.

**How kits fit the code:** the shared body (aim, movement, reactions, skill level) stays the same. Each kit adds its own
profile: preferred distance, when to use each ability, combos, and how to escape. The bot also needs to know every
*opponent's* kit, so it can dodge a hook differently from a smoke bomb.

| Playstyle | Kits | What the bot must learn |
|---|---|---|
| **Close fighters** | Brute, Assassin, Dragonborn, Viking | Closing in, landing setups, follow-up hits |
| **Ranged** | Star Ranger, Sky Striker, Winter Warden | Keeping distance, leading shots, using height |
| **Support and summons** | Paladin, Divine Angel, Pale Ent, Necro Knight | Healing allies, placing objects, directing troops |

**Why Brute first:** it combines simple melee with two aimed abilities and an ultimate, so it exercises every shared
system. Flint already plays it, so we have decisions to port and an opponent to compare against.

## 6. How it adapts

1. **Measure (code):** preferred distance, swing rhythm, strafe habits, their kit and favourite abilities, when they retreat.
2. **Adjust fast (code):** small changes within a fight, such as spacing.
3. **Switch plans (code):** pick a counter from a fixed list, for example baiting out a Brute's hook before closing in.
4. **Remember:** save a small profile per opponent for the next fight.

Adapting changes *what* the bot tries. The skill level controls *how well* it does it, and never changes by itself.

## 7. Work to be done

We stop for your review after each phase.

| Phase | Work | Done when |
|---|---|---|
| **1. Connect** | Review and test the friend's prototype, if shared; join the server; pick a team and kit; read health, cooldowns, orbs and statuses; check how launches and pulls move the bot | It enters a match as Brute and reports its state correctly |
| **2. Human body + Brute basics** | Skill level and drift, reaction delay, aim, movement, swings, **and casting Brute's abilities**. Port Flint's senses | It fights with its full kit, looks human to you, and Beginner and Expert feel clearly different |
| **3. Fighting well as Brute** | Port and test Flint's ability choices, target choice and dodging; then improve spacing, setups and retreats | It beats Flint over a set of fights, and wins some against you at Intermediate or Advanced |
| **4. Close and ranged kits** | Assassin, Dragonborn, Viking, then Star Ranger, Sky Striker, Winter Warden | Each kit plays differently and uses every ability sensibly |
| **5. Adaptation** | Opponent stats, counter-plans per kit, saved profiles | Repeating one trick stops working as well |
| **6. Support kits and objectives** | Paladin, Divine Angel, Pale Ent, Necro Knight; capturing and defending points | It helps its team in a full match |
| **7. Server integration** | Summon and dismiss commands, start message, automatic summoning, choosing level and kit | A player can summon the bot and fight full rounds |

- **Order:** in sequence. The summon command could move earlier if you want it sooner.

### Timeline
- **My part:** roughly 5–15 minutes per phase to write and run the code, or 1–2 hours in total. Phases 4 and 6 will be at the high end, because of the number of kits. This is a rough guess that
  doesn't include fixes after your playtests.
- **Your part sets the pace:** reviewing and fighting the bot. Phases 2 and 3 will need the most tuning rounds, because
  "feels human" can only be judged by playing.

## 8. Risks

| Risk | Plan |
|---|---|
| Mineflayer's physics may differ slightly from the real game | Check in Phase 1, before tactics depend on it |
| Network delay adds to the simulated reaction delay | Measure ping and subtract it |
| The friend's host may not allow running a separate program | Ask before Phase 7; the bot can also run on another machine, with more delay |
| Existing code has hidden faults | Test each piece before building on it (section 2) |
| Kit numbers change between versions | Keep them in one data file, taken from the 41.4 settings |
| Many abilities are shown only through particles and display items | Check in Phase 1 what the bot can actually see, before writing dodges |
| Testing on a live server can disturb other players | Agree on test times, or use Training Grounds |

## 9. Still open

Questions and server changes for the friend are in [ChickenHandoff.md](ChickenHandoff.md).

- **Blocking Phase 1:** the server only accepts logged-in Minecraft accounts, so the bot can't join yet.
- **Could change the plan:** seeing the Mineflayer prototype, and whether the final bot should extend Flint.

**Left out unless you ask:** player-style chat.

# Saxillion

The Class of '27 game: a Langley High School rarity trivia game. Name one answer per prompt; the rarer the answer, the deeper you go through campus, and the class-year ladder (Freshman up to One in a Saxillion) tells you how rare your answer was.

## Run it

```
npm install
npm run dev      # http://localhost:3000
npm run build
npx tsx --test src/game/engine.test.ts src/utils/sound.test.ts
```

## Add or edit questions

Questions live in `src/data/questions.json`. Each prompt looks like this:

```json
{
  "id": "unique-id",
  "category": "Community",
  "prompt": "Name a bridge that carries traffic across the Potomac River in the D.C. area.",
  "sourceNote": "Where the facts come from",
  "answers": [
    {
      "canonical": "Chain Bridge",
      "aliases": ["chain"],
      "tier": "plankton",
      "fact": "Shown after the answer is revealed."
    }
  ]
}
```

- `category` is one of: Teachers, Clubs, Courses, Athletics, Traditions, Community, School Life.
- `tier` is one of: `plankton` (Common, 10 pts), `too_clever` (15), `schooler` (30), `rare` (60), `deep_cut` (85), `saxillio` (100).
- Tier names in the game are the class-year ladder: `plankton` = Freshman, `too_clever` = Sophomore, `schooler` = Junior, `rare` = Senior, `deep_cut` = Saxon, `saxillio` = One in a Saxillion.
- Rarity tiers are estimates, not crowd data. Re-tier any answer you think is wrong.
- Every prompt needs at least 6 answers and one `saxillio` answer.
- There are no real student names in the bank on purpose. Add people-name prompts only if the people have agreed to be in the game.
- Typos are forgiven, but list the nicknames and short forms people really type as `aliases`.
- The test suite checks the file for duplicate ids, unknown tiers, clashing aliases and missing top answers.

## Characters

Otto and the past principals are drawn in `src/game/characters.ts`. The six staff characters come from `src/data/staffCharacters.json`: change `name`, `shortName`, `role` and `quip` there, and adjust `look` (hair, glasses, suit, tie colors) to restyle a sprite.

## Art

- **Field background:** `src/assets/images/langley_field_world.png` is one wide, seamlessly looping football-field strip (stands, crowd, scoreboard, goalpost, ad boards, yard lines). It slides as you gain yards. Regenerate or restyle it with `python3 tools/make_field_world.py` (needs Pillow and numpy).
- **Yards:** every point is one yard, so a perfect run is 700 yards. Internally depth is still stored in metres (10 per point), and `formatYards()` / `metersToYards()` in `engine.ts` do the conversion.
- **Characters:** `src/game/sprites.ts` draws every person from a look (hair, glasses, beard, suit, tie, lapels, accessories) with outlines, shading and a four-frame run cycle. Otto has his own drawing. Principals' looks are in `src/data/characterLooks.json` and staff looks in `src/data/staffCharacters.json`.

# Accent Trainer

Train your ear to tell accents of English apart, on about 2,800 real voices.

**Use it here: [samplesize1.com/tools/accent-trainer](https://samplesize1.com/tools/accent-trainer/)**

Made by [@samplesize_1](https://www.instagram.com/samplesize_1/). Every voice comes from the [Speech Accent Archive](https://accent.gmu.edu/), where everyone reads the same paragraph, so the words stay fixed and only the accent changes.

## What it does

- 70 accents in a tree: families (Romance, Slavic, East Asian…), the accents in them (Spanish, Russian, Korean…) and regional varieties (Southern US, Northern England, Gulf Arabic…)
- A course of 23 sets in four levels, from "which part of the world?" down to regions of one country, plus sets you pick yourself
- **Explore**: what gives each accent away, tied to the exact words of the paragraph where you can hear it, with many voices to step through
- **Compare**: two accents side by side on the same opening lines, with their differences lined up
- **Learn**: hear a clip, choose, and see who was speaking and why. Accents you miss come up more often, a missed recording returns a few questions later, and no voice is used twice in a row
- **Test**: a score on voices that never appear in Learn, so it measures whether you know the accent and not the people
- **Progress** (under the settings): how each set is going and which accents you mix up, with a one-click drill for any pair
- Three clip lengths (shorter is harder), hints, keyboard shortcuts, a clean view for recording, and a phone layout
- It is in English and 25 other languages (German, Spanish, French, Italian, Dutch, Portuguese, Polish, Russian, Ukrainian, Japanese, Korean, Chinese simplified and traditional, Turkish, Vietnamese, Indonesian, Swedish, Greek, Hungarian, Hindi, Bengali, Arabic, Persian, Hebrew and Urdu): the interface, the names of the accents, sets and levels, and the accents' notes and the tips. The paragraph and the speakers' details are in English. Progress stays in your browser: no account, nothing is sent anywhere

## Run it yourself

It's a plain web page with no build step. Browsers won't load its scripts from a page opened straight from disk, so serve the folder with any static file server:

```sh
git clone https://github.com/SampleSize1/Accent-Trainer.git
cd Accent-Trainer
python3 -m http.server 8000
```

Then open http://localhost:8000.

| File | What it is |
| --- | --- |
| `index.html`, `style.css` | The page and its styles |
| `js/app.js` | The page's behaviour: one state object, one action per control |
| `js/core/` | The learning logic, with no page code: the accent tree, voice pools and the practice/test split, question choice, progress, tests |
| `js/views/` | The markup of each screen |
| `js/player.js` | Plays one stretch of one recording |
| `data/accents.js` | The accents: who belongs to each, and what to listen for |
| `data/decks.js` | The course: which accents each set asks you to tell apart |
| `data/contrasts.js` | The quickest way to tell commonly confused pairs apart |
| `data/passage.js` | The paragraph every speaker reads |
| `data/speakers.js` | The archive's speakers, each placed on an accent (generated) |
| `data/audio.js` | Where recordings are loaded from (generated) |
| `js/text.js` | Every word the page's code shows (English) |
| `language.js` | Languages: picks one (a `?lang=` link, the one picked before, the browser's), the menu, and the text in it |
| `progress.js` | Saves progress in the browser (localStorage) |

## Licences and credits

- **Code** (everything in `js/`, the page and styles, `data/accents.js`, `data/decks.js`, `data/contrasts.js`): MIT, see [LICENSE](LICENSE).
- **Recordings, the paragraph and speaker details**: [Speech Accent Archive](https://accent.gmu.edu/), Steven H. Weinberger, George Mason University, [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Not for commercial use; see [licenses/speech-accent-archive.txt](licenses/speech-accent-archive.txt).

The listening notes describe common tendencies of each accent, not every speaker. A fluent speaker may show only one or two of them.

## Updates and feedback

This repository is copied automatically from [samplesize1.com](https://samplesize1.com/tools/) whenever the tool changes, so edits made directly here would be overwritten. Found a mislabelled recording or a listening note that's wrong? [Open an issue](https://github.com/SampleSize1/Accent-Trainer/issues).

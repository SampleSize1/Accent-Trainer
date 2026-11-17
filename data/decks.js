/* The course: sets of accents to tell apart, from broad to fine.
 *
 * Each set lists the accents offered as answers (ids from accents.js). A recording counts for an
 * answer when its speaker belongs to that accent or to one of its varieties, so "North American"
 * accepts a speaker from Texas or from Toronto.
 *
 * Level 1  parts of the world
 * Level 2  countries and languages
 * Level 3  close neighbours
 * Level 4  regions within one country or language
 *
 * An answer is left out of a set while the archive has too few voices for it (see MIN_VOICES in
 * js/core/pool.js), and comes back by itself when a rebuild of the data brings more.
 */

export const LEVELS = [
	{ level: 1, name: 'Parts of the world', blurb: 'The broadest split. Start here.' },
	{ level: 2, name: 'Countries and languages', blurb: 'One step finer: which language or country.' },
	{ level: 3, name: 'Close neighbours', blurb: 'Accents that share most of their sounds.' },
	{ level: 4, name: 'Regions', blurb: 'Varieties inside one country or one language.' },
];

export const DECKS = [
	/* Level 1 */
	{
		id: 'world-english', level: 1, name: 'English around the world',
		blurb: 'People who grew up speaking English. Where?',
		accents: ['north-american', 'english-england', 'scottish', 'irish', 'australian'],
	},
	{
		id: 'world-regions', level: 1, name: 'Which part of the world?',
		blurb: 'People who learned English as a second language. Which region are they from?',
		accents: ['romance', 'germanic', 'slavic', 'middle-eastern', 'south-asian', 'east-asian'],
	},

	/* Level 2 */
	{
		id: 'europe-west', level: 2, name: 'Western Europe',
		blurb: 'The six big languages of Western Europe.',
		accents: ['spanish', 'portuguese', 'french', 'italian', 'german', 'dutch'],
	},
	{
		id: 'asia', level: 2, name: 'Across Asia',
		blurb: 'From the Gulf to Japan.',
		accents: ['arabic', 'south-asian', 'chinese', 'japanese', 'korean', 'vietnamese'],
	},
	{
		id: 'world-regions-all', level: 2, name: 'All eight regions',
		blurb: 'The full map, with Southeast Asia and Africa added.',
		accents: ['romance', 'germanic', 'slavic', 'middle-eastern', 'south-asian', 'east-asian', 'southeast-asian', 'african'],
	},
	{
		id: 'famous-ten', level: 2, name: 'Ten famous accents',
		blurb: 'The second-language accents people most often try to name.',
		accents: ['spanish', 'french', 'italian', 'german', 'russian', 'arabic', 'south-asian', 'chinese', 'japanese', 'korean'],
	},

	/* Level 3 */
	{
		id: 'east-asia', level: 3, name: 'East Asia',
		blurb: 'Chinese, Japanese or Korean, and which Chinese.',
		accents: ['mandarin', 'cantonese', 'japanese', 'korean'],
	},
	{
		id: 'southeast-asia', level: 3, name: 'Southeast Asia',
		blurb: 'Four accents that all lose the ends of words, each in its own way.',
		accents: ['vietnamese', 'thai', 'filipino', 'indonesian-malay'],
	},
	{
		id: 'romance', level: 3, name: 'Romance languages',
		blurb: 'Five accents with the same even rhythm.',
		accents: ['spanish', 'portuguese', 'french', 'italian', 'romanian'],
	},
	{
		id: 'germanic', level: 3, name: 'Germanic languages',
		blurb: 'Light accents that hide in single sounds.',
		accents: ['german', 'dutch', 'scandinavian'],
	},
	{
		id: 'slavic', level: 3, name: 'Slavic languages',
		blurb: 'Russian and its neighbours.',
		accents: ['russian', 'polish', 'bulgarian', 'macedonian', 'serbo-croatian'],
	},
	{
		id: 'middle-east', level: 3, name: 'Middle East',
		blurb: 'Four unrelated languages that are often lumped together.',
		accents: ['arabic', 'persian', 'turkish', 'hebrew'],
	},
	{
		id: 'south-asia', level: 3, name: 'South Asia',
		blurb: 'The hardest neighbours: they share nearly everything.',
		accents: ['hindi-urdu', 'bengali', 'nepali', 'punjabi', 'dravidian'],
	},
	{
		id: 'africa', level: 3, name: 'Africa',
		blurb: 'West, East and the Horn.',
		accents: ['west-african', 'ethiopian-eritrean', 'east-african'],
	},
	{
		id: 'britain-ireland', level: 3, name: 'Britain and Ireland',
		blurb: 'North or south of England, Scotland, Wales, or either side of the Irish border.',
		accents: ['england-south', 'england-north', 'scottish', 'welsh', 'irish', 'northern-irish'],
	},
	{
		id: 'north-america', level: 3, name: 'American or Canadian?',
		blurb: 'A famously hard pair.',
		accents: ['american', 'canadian'],
	},
	{
		id: 'down-under', level: 3, name: 'Australian or New Zealander?',
		blurb: 'One vowel settles it.',
		accents: ['australian', 'new-zealand'],
	},

	/* Level 4 */
	{
		id: 'us-regions', level: 4, name: 'Regions of the United States',
		blurb: 'Five regions. Among younger speakers the differences are small.',
		accents: ['us-south', 'us-new-england', 'us-new-york', 'us-midwest', 'us-west'],
	},
	{
		id: 'spanish-varieties', level: 4, name: 'Spain or Latin America?',
		blurb: 'Spanish speakers from either side of the Atlantic.',
		accents: ['spanish-spain', 'spanish-latam'],
	},
	{
		id: 'arabic-varieties', level: 4, name: 'Arabic: three regions',
		blurb: 'The Gulf, the Levant and Iraq, or North Africa.',
		accents: ['arabic-gulf', 'arabic-levant', 'arabic-north-africa'],
	},
	{
		id: 'dutch-varieties', level: 4, name: 'Netherlands or Flanders?',
		blurb: 'Dutch speakers from the two sides of the border.',
		accents: ['dutch-netherlands', 'dutch-belgium'],
	},
	{
		id: 'french-varieties', level: 4, name: 'France or Quebec?',
		blurb: 'French speakers from Europe or from Canada.',
		accents: ['french-france', 'french-canada'],
	},
	{
		id: 'mandarin-varieties', level: 4, name: 'Mainland China or Taiwan?',
		blurb: 'Mandarin speakers from the mainland or from Taiwan.',
		accents: ['mandarin-mainland', 'mandarin-taiwan'],
	},
];

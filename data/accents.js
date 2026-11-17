/* The accents this tool teaches, as a tree: families, the accents in them, and regional varieties.
 *
 * Each entry says three things:
 *   match    which archive speakers belong to it (used by the build step, see tools-src/…/build/classify.mjs)
 *   summary  the accent in one line
 *   cues     what to listen for, each tied to words in the paragraph every speaker reads
 *
 * A speaker belongs to the deepest entry that matches, and to all of its parents. So a speaker
 * born in Glasgow is 'scottish', and through it 'british-irish' and 'native'.
 *
 * Cues describe common tendencies of an accent, not every speaker: a fluent speaker may show
 * only one or two of them. They are written so a learner knows which word to listen to.
 *
 * match fields (all given fields must match; each is a list of accepted values):
 *   native     true: English is the first language. false: it is not.
 *   l1         first language, as the archive spells it
 *   country    country of birth
 *   region     state, province or nation of birth (the part before the country)
 *   city       town of birth (the first part)
 *   anyPart    any part of the birthplace
 *   notL1      first languages that rule a speaker out
 * A list of such objects means "any of these".
 *
 * minOnset: second-language speakers who started English very young are normally left out, because
 * many of them have little accent left. Where English is taught from the first school years and the
 * local accent survives it (India, Nigeria, the Philippines, Hong Kong…), minOnset: 0 keeps them.
 * It applies to the entry and everything beneath it.
 */

/** Kinds of cue. Two accents' cues of the same kind are shown side by side in Compare. */
export const CUE_KINDS = {
	r: 'R sounds',
	th: 'TH sounds',
	vowel: 'Vowels',
	l: 'L sounds',
	t: 'T sounds',
	final: 'Ends of words',
	cluster: 'Consonant clusters',
	vw: 'V and W',
	stops: 'P, T, K, B, D, G',
	sib: 'S, Z, SH, CH',
	h: 'H',
	ng: 'NG',
	rhythm: 'Rhythm and melody',
};

/** A cue: kind, a short title, what you hear, and the words in the paragraph to hear it in. */
const cue = (k, t, d, w = []) => ({ k, t, d, w });

const US_SOUTH = ['north carolina', 'south carolina', 'georgia', 'alabama', 'mississippi', 'louisiana', 'tennessee', 'kentucky', 'arkansas', 'texas', 'oklahoma', 'west virginia'];
const US_NEW_ENGLAND = ['massachusetts', 'connecticut', 'rhode island', 'vermont', 'new hampshire', 'maine'];
const US_MIDWEST = ['illinois', 'michigan', 'wisconsin', 'minnesota', 'ohio', 'indiana', 'iowa', 'missouri', 'kansas', 'nebraska', 'north dakota', 'south dakota'];
const US_WEST = ['california', 'washington', 'oregon', 'colorado', 'utah', 'idaho', 'arizona', 'nevada', 'new mexico', 'montana', 'wyoming', 'alaska', 'hawaii'];
const NYC_AREA = [
	'new york', 'new york city', 'brooklyn', 'queens', 'bronx', 'the bronx', 'manhattan', 'staten island', 'long island',
	'bay shore', 'bethpage', 'lindenhurst', 'mineola', 'ronkonkoma', 'pelham', 'mt. kisco', 'yonkers', 'hempstead', 'flushing',
	'jersey city', 'clifton', 'summit', 'newark', 'hoboken', 'paterson', 'elizabeth', 'bayonne',
];
const NY_GREAT_LAKES = ['rochester', 'syracuse', 'buffalo', 'albion', 'avon'];

const ENGLAND_SOUTH = [
	'london', 'harrow', 'middlesex', 'oxford', 'oxfordshire', 'henley on thames', 'aylesbury', 'buckinghamshire', 'surrey', 'camberley',
	'walton-on-thames', 'windsor', 'st. albans', 'hertfordshire', 'leighton buzzard', 'bedfordshire', 'bournemouth', 'bournesmouth',
	'southampton', 'southhampton', 'littlehampton', 'shanklin', 'isle of wight', 'exminster', 'exminister', 'devon', 'cornwall', 'bristol', 'gloucester',
	'bury st. edmunds', 'suffolk', 'great yarmouth', 'norfolk', 'norwich', 'cambridge', 'essex', 'kent', 'sussex', 'brighton', 'reading',
	'portsmouth', 'hampshire', 'berkshire', 'dorset', 'somerset', 'wiltshire', 'plymouth', 'exeter', 'bath', 'ipswich', 'luton', 'slough',
];
const ENGLAND_NORTH = [
	'leeds', 'york', 'yorkshire', 'manchester', 'salford', 'lancashire', 'blackpool', 'leyland', 'birkenhead', 'liverpool', 'st. helens', 'merseyside', 'middlesbrough', 'chester',
	'grimsby', 'lincolnshire', 'newcastle', 'sunderland', 'durham', 'sheffield', 'bradford', 'hull', 'bolton', 'preston', 'carlisle', 'cumbria',
	// The Midlands share the two vowels that split England in half ('brother' and 'ask'), so they sit with the North.
	'birmingham', 'dudley', 'derby', 'castle donington', 'leicester', 'nottingham', 'nottinghamshire', 'hucknall', 'leamington spa',
	'lemington spa', 'warwickshire', 'polesworth', 'staffordshire', 'rutland', 'stratford-on-avon', 'strattford-on-avon', 'coventry',
	'wolverhampton', 'stoke-on-trent', 'stoke', 'northampton', 'worcester',
];

const AFRICA_WEST = ['nigeria', 'ghana', 'sierra leone', 'liberia', 'gambia', 'the gambia'];
const AFRICA_HORN = ['ethiopia', 'eritrea'];
const AFRICA_EAST = ['kenya', 'uganda', 'tanzania', 'rwanda', 'burundi', 'malawi', 'zambia', 'zimbabwe'];
const AFRICA_OTHER = [
	'senegal', 'mali', 'guinea', 'ivory coast', 'cameroon', 'democratic republic of congo', 'congo', 'gabon', 'togo', 'benin', 'burkina faso',
	'niger', 'chad', 'somalia', 'sudan', 'south sudan', 'angola', 'mozambique', 'botswana', 'namibia', 'madagascar', 'mauritius', 'equatorial guinea',
];
const LATIN_AMERICA = [
	'mexico', 'guatemala', 'el salvador', 'el salvadore', 'honduras', 'nicaragua', 'costa rica', 'panama', 'cuba', 'dominican republic', 'puerto rico',
	'colombia', 'venezuela', 'ecuador', 'peru', 'bolivia', 'chile', 'argentina', 'uruguay', 'paraguay',
];
const COLONIAL_L1 = ['english', 'french', 'portuguese', 'spanish', 'arabic', 'afrikaans', 'italian', 'german', 'dutch'];

export const ACCENTS = [
	/* ───────────────────────── English as a first language ───────────────────────── */
	{
		id: 'native', name: 'First-language English', kind: 'family', parent: null,
		match: { native: [true] },
		summary: 'English from birth. The small words shrink and the stressed ones carry the rhythm.',
		cues: [
			cue('rhythm', 'Small words nearly vanish', 'Native speakers squash the little words: “to”, “of”, “and”, “a”, “for”, “at” get a quick neutral “uh”. A second-language speaker usually gives them full weight.', ['to', 'of', 'and', 'a', 'for', 'at', 'the', 'from', 'can']),
		],
	},
	{
		id: 'north-american', name: 'North American', kind: 'accent', parent: 'native',
		match: { country: ['usa', 'canada'] },
		summary: 'Every R sounded, and a T between vowels that turns into a quick D.',
		cues: [
			cue('r', 'Every R is sounded', 'The R after a vowel is fully pronounced, tongue bunched or curled.', ['her', 'store', 'for', 'brother']),
			cue('t', 'T becomes a quick D', '“meet her” runs together as “meeder”: the T is a soft tap, not a crisp T.', ['meet']),
			cue('vowel', 'One flat A', '“ask”, “plastic”, “snack” and “bags” all share the flat A of “cat”. There is no long “ah” in “ask”.', ['ask', 'plastic', 'snack', 'slabs', 'bags']),
			cue('vowel', 'Open “ah” for short O', '“Bob” sounds like “Bahb” and “frog” is open and unrounded.', ['bob', 'frog']),
		],
	},
	{
		id: 'american', name: 'American', kind: 'accent', parent: 'north-american',
		match: { country: ['usa'] },
		summary: 'The North American baseline. Region shows up mostly in the vowels.',
		cues: [
			cue('vowel', 'A stays low before G', 'Outside the Upper Midwest, “bags” keeps the same A as “snack”. A Canadian “bags” often drifts toward “baygs”.', ['bags', 'snack']),
			cue('vowel', 'Region lives in the vowels', 'Consonants barely change across the US. To place an American, listen to “five”, “call”, “Bob”, “bags” and “spoons”.', ['five', 'call', 'bob', 'bags', 'spoons']),
		],
	},
	{
		id: 'us-south', name: 'Southern US', kind: 'variety', parent: 'american',
		match: { region: US_SOUTH },
		summary: 'A slower drawl: “five” flattens to “fahv” and short vowels stretch into two.',
		cues: [
			cue('vowel', '“five” flattens', 'The glide in “five” disappears: “fahv”. This is the single most reliable Southern cue.', ['five']),
			cue('vowel', 'The drawl', 'Short vowels stretch and break in two: “red” toward “ray-ud”, “kids” toward “kee-uds”, “bags” toward “bay-ugs”.', ['red', 'kids', 'bags', 'six', 'big']),
			cue('vowel', 'E becomes I before N', '“Wednesday” starts like “Win-”; “things” and “bring” lean toward “thangs” and “brang”.', ['wednesday', 'things', 'bring']),
			cue('vowel', 'Fronted OO and OH', '“spoons”, “blue” and “scoop” start far forward in the mouth, and “snow” and “go” begin with an “eh” colour.', ['spoons', 'blue', 'scoop', 'snow', 'go']),
			cue('rhythm', 'Unhurried melody', 'A slower pace with long stressed syllables and a wide rise and fall.'),
		],
	},
	{
		id: 'us-new-england', name: 'New England', kind: 'variety', parent: 'american',
		match: { region: US_NEW_ENGLAND },
		summary: 'Eastern New England can drop its Rs and round the vowel of “Bob”.',
		cues: [
			cue('r', 'R may disappear', 'Around Boston and up the coast, “store” becomes “stoah” and “her” loses its R. Many younger speakers keep the R, so its absence tells you more than its presence.', ['her', 'store', 'for', 'brother']),
			cue('vowel', '“Bob” and “call” match', '“Bob”, “frog”, “call” and “small” share one rounded vowel, so “Bob” leans toward “Bawb”.', ['bob', 'frog', 'call', 'small']),
			cue('vowel', 'Broad A in “ask”', 'Traditional speakers give “ask” a longer, more open “ah”.', ['ask']),
		],
	},
	{
		id: 'us-new-york', name: 'New York City', kind: 'variety', parent: 'american',
		match: { region: ['new york', 'new jersey'], city: NYC_AREA },
		summary: 'A raised, rounded “aw” in “call” and “small”, and a short A that splits in two.',
		cues: [
			cue('vowel', 'Raised “aw”', '“call”, “small”, “also” and “store” get a high, rounded vowel that glides inward: “caw-ul”, “smaw-ul”.', ['call', 'small', 'also', 'store', 'frog']),
			cue('vowel', 'Two different short As', '“ask”, “bags” and “slabs” are tense and raised (“eh-uhsk”), while “snack” stays flat. Hearing both in one speaker is the New York fingerprint.', ['ask', 'bags', 'slabs', 'snack']),
			cue('r', 'R may disappear', 'Traditional New York speech drops R after vowels: “brother” as “bruthuh”. It comes and goes within one speaker.', ['her', 'store', 'for', 'brother']),
			cue('th', 'TH toward D and T', '“these” and “the” can start with a D-like sound, and “things” with a T-like one.', ['these', 'the', 'things', 'three', 'with']),
		],
	},
	{
		id: 'us-midwest', name: 'Midwest & Great Lakes', kind: 'variety', parent: 'american',
		match: [{ region: US_MIDWEST }, { region: ['new york'], city: NY_GREAT_LAKES }],
		summary: 'Great Lakes cities raise the A of “snack”; the Upper Midwest keeps long pure Os.',
		cues: [
			cue('vowel', 'Raised A', 'Around Chicago, Detroit and Cleveland the A in “snack”, “ask” and “plastic” climbs toward “ee-ah”: “snee-ack”.', ['snack', 'ask', 'plastic', 'slabs']),
			cue('vowel', '“Bob” moves forward', 'In the same cities “Bob” slides toward “Bab”.', ['bob', 'frog']),
			cue('vowel', 'Long pure O', 'Minnesota and Wisconsin hold “snow”, “go” and “also” as one long, steady “oh”, and “bags” rises to “baygs”.', ['snow', 'go', 'also', 'bags']),
			cue('r', 'A strong R', 'Fully sounded, often a little harder than on the coasts.', ['her', 'store', 'brother']),
		],
	},
	{
		id: 'us-west', name: 'Western US', kind: 'variety', parent: 'american',
		match: { region: US_WEST },
		summary: 'The least marked American sound. “Bob” and “call” share a vowel, and OO starts forward.',
		cues: [
			cue('vowel', '“Bob” and “call” match', '“call”, “small”, “Bob” and “frog” all share one open, unrounded “ah”.', ['call', 'small', 'bob', 'frog']),
			cue('vowel', 'Fronted OO', 'In California especially, “spoons”, “blue” and “scoop” start forward, close to “spewns”.', ['spoons', 'blue', 'scoop']),
			cue('vowel', 'A lowers, except before N', '“ask” and “snack” open toward “ahsk”, while “and” and “can” stay tense.', ['ask', 'snack', 'and', 'can']),
			cue('rhythm', 'Nothing stands out', 'No dropped Rs, no drawl, no raised vowels. The absence of other cues is the cue.'),
		],
	},
	{
		id: 'canadian', name: 'Canadian', kind: 'accent', parent: 'north-american',
		match: { country: ['canada'] },
		summary: 'Close to Western US, with a lowered, backed A and “bags” that rises to “baygs”.',
		cues: [
			cue('vowel', '“bags” rises', 'Before G the A climbs: “bags” toward “baygs”.', ['bags']),
			cue('vowel', 'A pulled back', '“ask”, “snack” and “plastic” open toward “ah”: “plahstic”. This is the Canadian Shift.', ['ask', 'snack', 'plastic', 'slabs']),
			cue('vowel', '“Bob” and “call” match', '“Bob”, “frog”, “call”, “small” and “also” share one slightly rounded vowel.', ['bob', 'frog', 'call', 'small', 'also']),
			cue('vowel', 'Steadier long vowels', 'On the Prairies “snow”, “go” and “maybe” glide less than in most of the US.', ['snow', 'go', 'maybe']),
			cue('rhythm', 'The famous cue is missing', 'This paragraph has no “about” or “house”, so the raised OU that gives Canadians away never appears. The A vowels have to do the work.'),
		],
	},
	{
		id: 'british-irish', name: 'British & Irish', kind: 'family', parent: 'native',
		match: { country: ['uk', 'ireland', 'isle of man'] },
		summary: 'A crisp T in “meet her”. R, the A of “ask” and the vowel of “brother” sort the regions.',
		cues: [
			cue('t', 'T stays a T', '“meet her” keeps a real T, or a catch in the throat, never the American D.', ['meet', 'at']),
			cue('vowel', 'Short rounded O', '“Bob” and “frog” have a short, rounded O, lips pushed forward.', ['bob', 'frog']),
		],
	},
	{
		id: 'scottish', name: 'Scottish', kind: 'accent', parent: 'british-irish',
		match: { anyPart: ['scotland'] },
		summary: 'A tapped R on every R, and short pure vowels with no glide.',
		cues: [
			cue('r', 'Tapped R everywhere', 'Every R is sounded, as a quick tap or a short trill, after vowels too.', ['her', 'store', 'for', 'brother', 'three', 'red', 'train', 'bring']),
			cue('vowel', 'Pure, clipped vowels', '“snow” and “go” are a plain “oh”; “snake” and “train” a plain “eh”. No glide at the end.', ['snow', 'go', 'snake', 'train', 'maybe', 'station']),
			cue('vowel', 'Fronted OO', '“spoons”, “blue” and “scoop” are made far forward, like French “u”.', ['spoons', 'blue', 'scoop']),
			cue('vowel', 'One short A', '“ask”, “plastic”, “snack” and “bags” share one short open A.', ['ask', 'plastic', 'snack', 'bags']),
			cue('l', 'Dark L throughout', 'L is thick even at the start of a syllable.', ['please', 'stella', 'blue', 'call']),
		],
	},
	{
		id: 'welsh', name: 'Welsh', kind: 'accent', parent: 'british-irish',
		match: { anyPart: ['wales'] },
		summary: 'A lilting melody that rises on the stressed syllable, and long pure vowels.',
		cues: [
			cue('rhythm', 'The lilt', 'Pitch jumps up on the stressed syllable and lingers there, giving a sing-song line.'),
			cue('vowel', 'Long pure vowels', '“snow”, “go”, “snake” and “train” are held steady, without a glide.', ['snow', 'go', 'snake', 'train']),
			cue('stops', 'Lengthened middle consonants', 'The consonant in the middle of a word is held: “Stel-la”.', ['stella', 'plastic']),
			cue('r', 'No R after vowels, a tap elsewhere', '“her” and “store” lose their R; “three” and “red” get a light tap.', ['her', 'store', 'three', 'red']),
		],
	},
	{
		id: 'northern-irish', name: 'Northern Irish', kind: 'accent', parent: 'british-irish',
		match: { anyPart: ['northern ireland'] },
		summary: 'A hard R, OO made at the front of the mouth, and statements that rise at the end.',
		cues: [
			cue('rhythm', 'Rising statements', 'Plain statements end on a rise, where most accents fall.'),
			cue('vowel', 'Very fronted OO', '“spoons”, “blue” and “scoop” sound close to “spyoons”.', ['spoons', 'blue', 'scoop']),
			cue('vowel', '“snake” breaks in two', '“snake”, “train” and “station” move toward “snee-uk”, “tree-un”.', ['snake', 'train', 'station', 'maybe']),
			cue('r', 'A hard R', 'Every R sounded, strongly curled, closer to American than to Scottish.', ['her', 'store', 'for', 'brother']),
			cue('vowel', 'Lowered short I', '“six”, “big” and “kids” drop toward “sex”, “beg”, “keds”.', ['six', 'big', 'kids']),
		],
	},
	{
		id: 'english-england', name: 'English', kind: 'accent', parent: 'british-irish',
		match: { country: ['uk'] },
		summary: 'R disappears after vowels, and “snow” starts from a neutral “uh”.',
		cues: [
			cue('r', 'No R after a vowel', '“her” is “huh”, “store” is “staw”, “brother” ends in “-uh”.', ['her', 'store', 'for', 'brother']),
			cue('vowel', '“snow” starts central', '“snow”, “go” and “also” begin from a neutral “uh” and glide up.', ['snow', 'go', 'also']),
			cue('t', 'Crisp or swallowed T', 'The T in “meet her” is either clearly released or replaced by a catch in the throat.', ['meet', 'at']),
		],
	},
	{
		id: 'england-south', name: 'Southern England', kind: 'variety', parent: 'english-england',
		match: { anyPart: ENGLAND_SOUTH },
		summary: '“ask” with a long “ah”, and “brother” with an open “uh”.',
		cues: [
			cue('vowel', 'Long “ah” in “ask”', '“ask” is “ahsk”, with the vowel of “father”.', ['ask']),
			cue('vowel', 'Open “uh” in “brother”', '“brother” has a clear open “uh”, different from the vowel of “put”.', ['brother']),
			cue('t', 'London: swallowed T', 'In and around London the T of “meet her” and “at” becomes a catch in the throat.', ['meet', 'at']),
			cue('th', 'London: TH toward F and V', '“things” as “fings”, “three” as “free”, “brother” as “bruvver”, “with” as “wiv”.', ['things', 'three', 'thick', 'brother', 'with']),
			cue('l', 'London: L toward W', 'An L at the end of a syllable turns into a “w”: “call” as “caw-w”, “small”, “will”.', ['call', 'small', 'will']),
			cue('vowel', 'London: wide “ay”', '“snake”, “train” and “station” open toward “snike”, “trine”.', ['snake', 'train', 'station', 'maybe']),
		],
	},
	{
		id: 'england-north', name: 'Northern England & Midlands', kind: 'variety', parent: 'english-england',
		match: { anyPart: ENGLAND_NORTH },
		summary: '“ask” with the short A of “cat”, and “brother” with the vowel of “put”.',
		cues: [
			cue('vowel', 'Short A in “ask”', '“ask” has the short flat A of “cat”, never “ahsk”.', ['ask']),
			cue('vowel', '“brother” like “put”', '“brother” is close to “broother”: there is no separate open “uh”.', ['brother']),
			cue('vowel', 'Pure long vowels', 'In Yorkshire and Lancashire, “snow” and “go” are a steady “oh” and “snake” and “train” a steady “eh”.', ['snow', 'go', 'snake', 'train']),
			cue('stops', 'Liverpool: breathy K and T', 'On Merseyside K and T at the end of a word turn hissy: “snack” as “snakh”, “thick” as “thikh”.', ['snack', 'thick', 'snake', 'meet']),
			cue('vowel', 'Birmingham: “five” as “foive”', 'In the West Midlands “five” starts rounded, and “please” drifts toward “pleyz”.', ['five', 'please']),
		],
	},
	{
		id: 'irish', name: 'Irish', kind: 'accent', parent: 'british-irish',
		match: { country: ['ireland'] },
		summary: 'A soft R on every R, and TH made as a T or D against the teeth.',
		cues: [
			cue('th', 'TH as T and D', '“things” as “tings”, “three” as “tree”, “thick” as “tick”, “these” as “dese”.', ['things', 'three', 'thick', 'these', 'with', 'the']),
			cue('r', 'Soft R everywhere', 'Every R is sounded, smooth and gentle.', ['her', 'store', 'for', 'brother']),
			cue('t', 'Breathy T at the end', 'A T at the end of “meet” or “at” is a soft hiss, close to “sh”.', ['meet', 'at']),
			cue('vowel', 'Pure long vowels', '“snow”, “go”, “snake” and “train” are steady, with no glide.', ['snow', 'go', 'snake', 'train']),
			cue('l', 'Clear L everywhere', 'L is light even at the end: “call”, “small”, “will”.', ['call', 'small', 'will']),
			cue('vowel', 'Dublin: “five” as “foive”', 'Local Dublin speech rounds the start of “five” and gives “brother” the vowel of “put”.', ['five', 'brother']),
		],
	},
	{
		id: 'australasian', name: 'Australian & New Zealand', kind: 'family', parent: 'native',
		match: { country: ['australia', 'new zealand'] },
		summary: 'No R after vowels, and “snake” that opens wide toward “snike”.',
		cues: [
			cue('vowel', '“snake” opens wide', '“snake”, “maybe”, “train” and “station” start low and open: “snike”, “mybe”.', ['snake', 'maybe', 'train', 'station']),
			cue('vowel', '“five” starts at the back', '“five” moves toward “foive”.', ['five']),
			cue('r', 'No R after a vowel', '“her” is “huh” and “store” is “staw”, as in England.', ['her', 'store', 'for', 'brother']),
			cue('t', 'T becomes a quick D', '“meet her” can run together as “meeder”, as in North America.', ['meet']),
			cue('rhythm', 'Rising endings', 'Statements often end on a rise.'),
		],
	},
	{
		id: 'australian', name: 'Australian', kind: 'accent', parent: 'australasian',
		match: { country: ['australia'] },
		summary: 'Short I tightens toward “ee”: “six” leans toward “seex”.',
		cues: [
			cue('vowel', 'Tight short I', '“six”, “thick”, “big” and “kids” are tense and high, leaning toward “seex” and “keeds”.', ['six', 'thick', 'big', 'kids']),
			cue('vowel', 'Long “ah” in “ask”', '“ask” is “ahsk”; “plastic” usually keeps the short A.', ['ask']),
			cue('vowel', 'A toward E', '“snack” and “bags” lean toward “sneck” and “begs”, but less than in New Zealand.', ['snack', 'bags']),
			cue('vowel', 'Fronted OO', '“spoons”, “blue” and “scoop” start forward and glide.', ['spoons', 'blue', 'scoop']),
		],
	},
	{
		id: 'new-zealand', name: 'New Zealand', kind: 'accent', parent: 'australasian',
		match: { country: ['new zealand'] },
		summary: 'Short I collapses to “uh” and short E climbs to “i”: “six red kids” as “sux rid kuds”.',
		cues: [
			cue('vowel', '“six” as “sux”', '“six”, “thick”, “big” and “kids” drop to a neutral “uh”: “sux”, “thuck”, “bug”, “kuds”. Australia goes the other way, toward “seex”.', ['six', 'thick', 'big', 'kids']),
			cue('vowel', '“red” as “rid”', '“red”, “fresh”, “Stella” and “Wednesday” rise toward “rid”, “frish”, “Stilla”, “Widnesday”.', ['red', 'fresh', 'stella', 'wednesday']),
			cue('vowel', '“snack” as “sneck”', '“snack”, “bags” and “plastic” rise toward “sneck”, “begs”, “plestic”.', ['snack', 'bags', 'plastic', 'slabs']),
		],
	},
	{
		id: 'caribbean', name: 'Caribbean', kind: 'accent', parent: 'native',
		match: { country: ['jamaica', 'trinidad', 'trinidad and tobago', 'barbados', 'guyana', 'the bahamas', 'bahamas', 'antigua and barbuda', 'belize', 'us virgin islands', 'grenada', 'st. lucia', 'dominica'] },
		summary: 'TH as T and D, pure vowels, and every syllable given its full weight.',
		cues: [
			cue('th', 'TH as T and D', '“these” as “dese”, “things” as “tings”, “three” as “tree”, “brother” as “brudda”.', ['these', 'things', 'three', 'with', 'brother', 'the', 'thick']),
			cue('vowel', 'Pure vowels', '“snake”, “maybe” and “train” are a steady “eh” or “ie”; “snow” and “go” a steady “oh”.', ['snake', 'maybe', 'train', 'snow', 'go']),
			cue('vowel', '“Bob” as “Bab”', 'Short O is unrounded and open: “Bab”, “frag”.', ['bob', 'frog']),
			cue('rhythm', 'Even weight, wide pitch', 'Syllables come at an even pace and the small words are not squashed, with wide swings in pitch.', ['to', 'of', 'and', 'for']),
		],
	},
	{
		id: 'south-african', name: 'South African', kind: 'accent', parent: 'native',
		match: { country: ['south africa'] },
		summary: 'No R after vowels, a deep back “ah” in “ask”, and short E raised toward “i”.',
		cues: [
			cue('vowel', 'Short I splits', '“with” and “will” drop toward “wuth” and “wull”, but next to K or G the I stays sharp: “six”, “kids”, “big”, “thick”.', ['with', 'will', 'six', 'kids', 'big', 'thick']),
			cue('vowel', 'Deep “ah” in “ask”', '“ask” has a long, very back “ah”, close to “awsk”.', ['ask']),
			cue('vowel', '“red” toward “rid”', '“red”, “fresh” and “Stella” rise, and “snack” and “bags” lean toward “sneck”, “begs”.', ['red', 'fresh', 'stella', 'snack', 'bags']),
			cue('vowel', '“five” flattens', 'In broader speech “five” loses its glide: “fahv”.', ['five']),
			cue('r', 'No R after a vowel', 'As in England; an R before a vowel may be tapped.', ['her', 'store', 'for', 'brother']),
		],
	},

	/* ───────────────────────── English as a second language ───────────────────────── */
	{
		id: 'l2', name: 'Second-language English', kind: 'family', parent: null,
		match: { native: [false] },
		summary: 'The sounds and rhythm of a first language carried over into English.',
		cues: [
			cue('rhythm', 'Even weight on every syllable', 'Most languages give each syllable similar time. Listen for “to”, “of”, “and” and “for” said in full, where a native speaker squashes them.', ['to', 'of', 'and', 'a', 'for', 'at', 'the']),
		],
	},

	/* Romance */
	{
		id: 'romance', name: 'Romance', kind: 'family', parent: 'l2',
		match: { l1: ['spanish', 'portuguese', 'french', 'italian', 'romanian', 'catalan', 'galician', 'sardinian'] },
		summary: 'Spanish, Portuguese, French, Italian, Romanian: five clear vowels and syllables at an even pace.',
		cues: [
			cue('vowel', 'Short I becomes “ee”', '“six”, “thick”, “big” and “kids” lengthen toward “seeks”, “theek”, “beeg”, “keeds”.', ['six', 'thick', 'big', 'kids', 'with', 'will']),
			cue('stops', 'No puff of air', 'P, T and K start without the little burst of breath: “please”, “call”, “toy” sound softer, close to B, D, G.', ['please', 'peas', 'call', 'toy', 'kids']),
			cue('rhythm', 'Machine-gun rhythm', 'Syllables come at an even rate and small words are said in full.', ['to', 'of', 'and', 'for']),
		],
	},
	{
		id: 'spanish', name: 'Spanish', kind: 'accent', parent: 'romance',
		match: { l1: ['spanish'] },
		summary: 'A vowel before S-clusters (“eStella”), no Z sound, and a tapped R.',
		cues: [
			cue('cluster', '“eStella”', 'A short “e” appears before S plus a consonant: “eStella”, “espoons”, “esnow”, “esmall”, “estore”, “estation”.', ['stella', 'store', 'spoons', 'snow', 'slabs', 'snack', 'small', 'snake', 'scoop', 'station']),
			cue('sib', 'No Z', 'Z comes out as a hissed S: “please”, “these”, “peas”, “cheese” and “bags” all end in “ss”.', ['please', 'these', 'things', 'peas', 'cheese', 'slabs', 'bags', 'kids']),
			cue('r', 'Tapped or rolled R', 'R is a quick tap of the tongue tip, rolled at the start of a word.', ['bring', 'fresh', 'frog', 'three', 'red', 'train', 'brother', 'her', 'store']),
			cue('vw', 'V toward B', '“five” leans toward “fibe”: V and B are one sound in Spanish.', ['five']),
			cue('sib', 'SH and CH swap', '“she” can come out as “chee”, and “cheese” as “sheese”.', ['she', 'cheese', 'fresh', 'station']),
			cue('final', 'Final consonants fade', 'Clusters at the end are trimmed: “and” as “an”, “kids” as “kis”.', ['and', 'kids', 'things', 'slabs']),
		],
	},
	{
		id: 'spanish-spain', name: 'Spanish (Spain)', kind: 'variety', parent: 'spanish',
		match: { country: ['spain'] },
		summary: 'TH is native to Spain, the S is thick and slushy, and H is raspy.',
		cues: [
			cue('th', 'A good TH', 'Castilian has its own TH, so “things”, “thick” and “three” are usually right.', ['things', 'thick', 'three']),
			cue('sib', 'A thick S', 'S is made with the tongue tip and sounds slightly “sh”-like.', ['six', 'spoons', 'snack', 'stella', 'also']),
			cue('h', 'A raspy H', '“her” starts with a rough sound from the back of the mouth.', ['her']),
		],
	},
	{
		id: 'spanish-latam', name: 'Spanish (Latin America)', kind: 'variety', parent: 'spanish',
		match: { country: LATIN_AMERICA },
		summary: 'TH becomes T or S, and the S is light, sometimes dropped at the end of a word.',
		cues: [
			cue('th', 'TH as T or S', '“things” as “tings” or “sings”, “three” as “tree”, “these” as “dese”.', ['things', 'thick', 'three', 'these', 'the', 'with']),
			cue('sib', 'A light S', 'S is thin and clean. Caribbean speakers often drop it at the end: “peas”, “kids”, “slabs”.', ['peas', 'kids', 'slabs', 'bags', 'things']),
			cue('h', 'A soft H', '“her” starts with a light breath, softer than in Spain.', ['her']),
		],
	},
	{
		id: 'portuguese', name: 'Portuguese', kind: 'accent', parent: 'romance',
		match: { l1: ['portuguese'] },
		summary: 'An “ee” added after final consonants, L that turns into W, and nasal vowels.',
		cues: [
			cue('final', 'An added “ee”', 'A small “ee” follows a final consonant: “big” as “biggy”, “Bob” as “Bobby”, “frog” as “froggy”, “snack” as “snacky”.', ['big', 'bob', 'frog', 'snack', 'thick', 'and']),
			cue('stops', 'T and D turn into CH and J', 'With that “ee” after them, T becomes “ch” and D becomes “j”: “meet” as “meechy”, “red” as “hedgy”, “plastic” as “plaschic”.', ['meet', 'at', 'red', 'plastic', 'need']),
			cue('l', 'Final L becomes W', '“call” as “caw”, “small” as “smaw”, “will” as “wiw”.', ['call', 'small', 'will']),
			cue('r', 'R at the start like H', 'Brazilians pronounce R at the start of a word as H: “red” as “hed”.', ['red']),
			cue('vowel', 'Nasal vowels', 'A vowel before N or M is hummed through the nose and the N itself fades: “and”, “can”, “train”, “station”, “from”.', ['and', 'can', 'train', 'station', 'from', 'spoons']),
		],
	},
	{
		id: 'french', name: 'French', kind: 'accent', parent: 'romance',
		match: { l1: ['french'] },
		summary: 'H dropped, TH as Z and S, a throaty R, and stress pushed to the last syllable.',
		cues: [
			cue('th', 'TH as Z and S', '“these” as “zeez”, “the” as “ze”, “things” as “sings”, “three” as “sree”, “brother” as “brozzer”.', ['these', 'the', 'things', 'thick', 'three', 'with', 'brother']),
			cue('h', 'Dropped H', '“her” loses its H: “’er”.', ['her']),
			cue('r', 'Throaty R', 'R is made at the back of the throat, a soft gargle.', ['bring', 'fresh', 'frog', 'three', 'red', 'train', 'brother']),
			cue('rhythm', 'Stress on the last syllable', '“StelLA”, “plasTIC”, “WednesDAY”, “staTION”: the end of each word and phrase is the heavy part.', ['stella', 'plastic', 'wednesday', 'station', 'maybe', 'also']),
			cue('vowel', 'Short I becomes “ee”', '“six” as “seeks”, “big” as “beeg”.', ['six', 'thick', 'big', 'kids']),
		],
	},
	{
		id: 'french-france', name: 'French (Europe)', kind: 'variety', parent: 'french',
		match: { country: ['france', 'belgium', 'switzerland'] },
		summary: 'France, Belgium, Switzerland. The textbook French accent: TH as Z and S.',
		cues: [
			cue('th', 'Z and S for TH', '“the” as “ze” and “things” as “sings”.', ['the', 'these', 'things', 'three']),
		],
	},
	{
		id: 'french-canada', name: 'French (Canada)', kind: 'variety', parent: 'french',
		match: { country: ['canada'] },
		summary: 'TH as D and T instead of Z and S, with more North American vowels.',
		cues: [
			cue('th', 'D and T for TH', 'Quebec speakers say “dese tings” and “tree”, where France says “zeez sings”.', ['these', 'the', 'things', 'three', 'with']),
			cue('stops', 'T and D with a hiss', 'T and D before “ee” pick up an S or Z: a slight “ts” in “plastic”.', ['plastic', 'need', 'kids']),
			cue('vowel', 'North American vowels', 'Vowels in “snack”, “Bob” and “call” are closer to Canadian English.', ['snack', 'bob', 'call']),
		],
	},
	{
		id: 'italian', name: 'Italian', kind: 'accent', parent: 'romance',
		match: { l1: ['italian'] },
		summary: 'A vowel added after final consonants (“big-a”), doubled consonants and a rolled R.',
		cues: [
			cue('final', 'An added “uh”', 'A small vowel follows a final consonant: “big-a”, “frog-a”, “Bob-a”, “and-a”, “red-a”.', ['big', 'frog', 'bob', 'and', 'red', 'snack', 'need']),
			cue('stops', 'Doubled consonants', 'A consonant in the middle of a word is held: “Stel-la”.', ['stella']),
			cue('r', 'Rolled R', 'R is trilled with the tongue tip.', ['bring', 'fresh', 'frog', 'three', 'red', 'train', 'brother']),
			cue('h', 'Dropped H', '“her” as “’er”.', ['her']),
			cue('th', 'TH as T and D', '“things” as “tings”, “three” as “tree”, “these” as “dese”.', ['things', 'three', 'thick', 'these', 'the', 'with']),
			cue('rhythm', 'A bouncing melody', 'Stressed vowels are stretched, with pitch rising and falling on each.'),
		],
	},
	{
		id: 'romanian', name: 'Romanian', kind: 'accent', parent: 'romance',
		match: { l1: ['romanian'] },
		summary: 'A Romance accent that keeps its H: rolled R, clear vowels, no added vowel.',
		cues: [
			cue('h', 'H is kept, and strong', '“her” has a clear, slightly rough H. French, Italian and Spanish speakers weaken or drop it.', ['her']),
			cue('r', 'Rolled R', 'A firm trill, sounded after vowels too.', ['her', 'store', 'brother', 'three', 'red', 'train']),
			cue('final', 'Clean endings', 'No vowel is added after “big” or “frog”, which separates it from Italian and Portuguese.', ['big', 'frog', 'bob']),
			cue('th', 'TH as T, D, S or Z', '“things” as “tings” or “sings”.', ['things', 'three', 'these', 'the']),
		],
	},

	/* Germanic */
	{
		id: 'germanic', name: 'Germanic', kind: 'family', parent: 'l2',
		match: { l1: ['german', 'bavarian', 'dutch', 'vlaams', 'frisian', 'swedish', 'danish', 'norwegian', 'icelandic', 'faroese', 'luxembourgeois', 'swiss german'] },
		summary: 'German, Dutch, Scandinavian: English-like rhythm, with voiced endings that harden.',
		cues: [
			cue('final', 'Endings harden', 'A voiced consonant at the end loses its voice: “bags” as “backs”, “kids” as “kits”, “frog” as “frock”, “Bob” as “Bop”, “red” as “ret”, “five” as “fife”.', ['bags', 'slabs', 'kids', 'frog', 'bob', 'big', 'red', 'five', 'please', 'cheese']),
			cue('vowel', 'A toward E', '“snack” and “bags” rise toward “sneck” and “begs”.', ['snack', 'bags', 'plastic', 'slabs']),
			cue('rhythm', 'Close to native rhythm', 'Stress and timing are near English, so the accent hides in single sounds.'),
		],
	},
	{
		id: 'german', name: 'German', kind: 'accent', parent: 'germanic',
		match: { l1: ['german', 'bavarian', 'swiss german'] },
		summary: 'W as V, TH as S and Z, and hardened endings.',
		cues: [
			cue('vw', 'W becomes V', '“we will” as “ve vill”, “with” as “vith”, “Wednesday” as “Vednesday”.', ['we', 'will', 'with', 'wednesday']),
			cue('th', 'TH as S and Z', '“things” as “sings”, “these” as “zeez”, “three” as “sree”.', ['things', 'these', 'three', 'thick', 'the', 'with']),
			cue('sib', 'S toward Z and SH', 'S before a vowel buzzes: “six” as “zix”, “also” as “alzo”. Some say “Shtella” and “shpoons”.', ['six', 'also', 'stella', 'spoons', 'store', 'station']),
			cue('r', 'Throaty R', 'R is made at the back of the throat and fades after a vowel: “her” as “heah”.', ['bring', 'fresh', 'three', 'red', 'her']),
		],
	},
	{
		id: 'dutch', name: 'Dutch', kind: 'accent', parent: 'germanic',
		match: { l1: ['dutch', 'vlaams', 'frisian'] },
		summary: 'Softer than German: TH as T and D, a slushy S, and a W halfway to V.',
		cues: [
			cue('th', 'TH as T and D', '“these things” as “dese tings”, “three” as “tree”. Germans say S and Z here.', ['these', 'things', 'three', 'thick', 'the', 'with']),
			cue('sib', 'A slushy S', 'S is made further back and sounds a little like “sh”.', ['six', 'stella', 'spoons', 'snow', 'snack', 'also']),
			cue('vw', 'W halfway to V', 'W is made with lip and teeth, softer than the German V.', ['we', 'will', 'with', 'wednesday']),
			cue('final', 'Endings harden', '“bags” as “backs”, “kids” as “kits”, “five” as “fife”.', ['bags', 'kids', 'five', 'big', 'red']),
		],
	},
	{
		id: 'dutch-netherlands', name: 'Dutch (Netherlands)', kind: 'variety', parent: 'dutch',
		match: { country: ['netherlands'] },
		summary: 'A thick American-like R at the end of a word, and gliding long vowels.',
		cues: [
			cue('r', 'Bunched R at the end', '“her”, “store” and “brother” end in a thick, American-sounding R.', ['her', 'store', 'for', 'brother']),
			cue('vowel', 'Gliding long vowels', '“snow”, “go” and “maybe” glide noticeably.', ['snow', 'go', 'maybe']),
			cue('sib', 'The slushiest S', 'The “sh”-like S is strongest in the Netherlands.', ['six', 'stella', 'spoons']),
		],
	},
	{
		id: 'dutch-belgium', name: 'Dutch (Flanders)', kind: 'variety', parent: 'dutch',
		match: { country: ['belgium'] },
		summary: 'A tapped R at the tip of the tongue, purer vowels and a cleaner S.',
		cues: [
			cue('r', 'Tapped R', 'R is a tap or short roll of the tongue tip.', ['her', 'store', 'bring', 'three', 'red']),
			cue('vowel', 'Steadier long vowels', '“snow”, “go” and “maybe” are held with little glide.', ['snow', 'go', 'maybe']),
			cue('rhythm', 'A softer delivery', 'Gentler overall, with a cleaner S than in the Netherlands.', ['six', 'stella']),
		],
	},
	{
		id: 'scandinavian', name: 'Scandinavian', kind: 'accent', parent: 'germanic',
		match: { l1: ['swedish', 'danish', 'norwegian', 'icelandic', 'faroese'] },
		summary: 'Swedish, Norwegian, Danish: a sing-song pitch, no Z, and CH as SH.',
		cues: [
			cue('rhythm', 'Sing-song pitch', 'Pitch bounces up and down across each stressed word, most of all in Swedish and Norwegian.'),
			cue('sib', 'No Z', '“please”, “these”, “peas” and “cheese” end in a hissed S.', ['please', 'these', 'peas', 'cheese', 'bags']),
			cue('sib', 'CH as SH', '“cheese” leans toward “sheese”.', ['cheese']),
			cue('vw', 'W toward V', '“we”, “will” and “Wednesday” can start with a V.', ['we', 'will', 'wednesday']),
			cue('th', 'TH as T and D', '“things” as “tings”, “these” as “dese”.', ['things', 'these', 'three', 'the']),
		],
	},

	/* Slavic */
	{
		id: 'slavic', name: 'Slavic', kind: 'family', parent: 'l2',
		match: { l1: ['russian', 'ukrainian', 'belarusan', 'polish', 'bulgarian', 'macedonian', 'serbian', 'croatian', 'bosnian', 'montenegrin', 'czech', 'slovak', 'slovenian'] },
		summary: 'Russian, Polish and their neighbours: a rolled R, W as V, and hardened endings.',
		cues: [
			cue('vw', 'W becomes V', '“we will” as “ve vill”, “with” as “vit”.', ['we', 'will', 'with', 'wednesday']),
			cue('r', 'Rolled R', 'R is tapped or trilled, and sounded after vowels.', ['her', 'store', 'brother', 'bring', 'three', 'red', 'train']),
			cue('vowel', 'Short I becomes “ee”', '“six” as “seeks”, “big” as “beeg”; and “snack” rises to “snek”.', ['six', 'big', 'kids', 'thick', 'snack', 'bags']),
			cue('final', 'Endings harden', '“bags” as “backs”, “frog” as “frock”, “Bob” as “Bop”.', ['bags', 'kids', 'frog', 'bob', 'big', 'red', 'slabs']),
		],
	},
	{
		id: 'russian', name: 'Russian', kind: 'accent', parent: 'slavic',
		match: { l1: ['russian', 'belarusan'] },
		summary: 'H as a rough “kh”, softened consonants before “ee”, and a heavy dark L.',
		cues: [
			cue('h', 'H as “kh”', '“her” starts with a rough sound from the back of the mouth: “kher”.', ['her']),
			cue('stops', 'A “y” slips in', 'Consonants soften before “ee”: “need” as “nyeed”, “meet” as “myeet”, “peas” as “pyeez”.', ['need', 'meet', 'peas', 'please', 'kids']),
			cue('l', 'Heavy dark L', 'L is thick and dark everywhere: “please”, “blue”, “plastic”.', ['please', 'blue', 'plastic', 'slabs', 'stella']),
			cue('ng', 'NG ends in K', '“things” as “sinks”, “bring” as “brink”.', ['things', 'bring']),
			cue('th', 'TH as S and Z, or T and D', '“things” as “sings”, “these” as “zeez”.', ['things', 'these', 'three', 'the']),
			cue('rhythm', 'Heavy falling melody', 'Strong stresses with pitch falling steeply after each.'),
		],
	},
	{
		id: 'ukrainian', name: 'Ukrainian', kind: 'accent', parent: 'slavic',
		match: { l1: ['ukrainian'] },
		summary: 'Close to Russian, but with a real breathy H and a softer overall sound.',
		cues: [
			cue('h', 'A real H', '“her” has a soft, voiced H, not the Russian “kh”.', ['her']),
			cue('vw', 'V toward W at the end', 'A final V softens toward W: “five” as “fi-w”.', ['five']),
			cue('vowel', 'Fuller unstressed vowels', 'Unstressed vowels keep their colour instead of blurring.', ['also', 'maybe', 'station']),
		],
	},
	{
		id: 'polish', name: 'Polish', kind: 'accent', parent: 'slavic',
		match: { l1: ['polish'] },
		summary: 'Stress on the second-to-last syllable, a clear L, and NG that ends in K or G.',
		cues: [
			cue('ng', 'NG ends in K or G', '“bring” as “brink”, “things” as “tinks”.', ['bring', 'things']),
			cue('l', 'Clear L', 'L is light, without the heavy darkness of Russian.', ['please', 'blue', 'plastic', 'call', 'small']),
			cue('th', 'TH as T, D or F', '“things” as “tings” or “fings”, “these” as “dese”.', ['things', 'these', 'three', 'thick', 'the']),
			cue('vowel', 'A dull short I', 'After a hard consonant short I turns dull and central: “six”, “with”.', ['six', 'with', 'will']),
			cue('rhythm', 'Steady second-to-last stress', 'Stress settles on the second-to-last syllable, giving a regular beat.', ['wednesday', 'plastic', 'station']),
		],
	},
	{
		id: 'czech-slovak', name: 'Czech & Slovak', kind: 'accent', parent: 'slavic',
		match: { l1: ['czech', 'slovak'] },
		summary: 'Stress always on the first syllable, and a real H.',
		cues: [
			cue('rhythm', 'First-syllable stress', 'Every word is stressed on its first syllable, with long and short vowels clearly different.', ['wednesday', 'plastic', 'station', 'maybe']),
			cue('h', 'A real H', '“her” has a voiced H, not “kh”.', ['her']),
			cue('final', 'Endings harden', '“bags” as “backs”, “kids” as “kits”.', ['bags', 'kids', 'frog', 'bob']),
		],
	},
	{
		id: 'bulgarian', name: 'Bulgarian', kind: 'accent', parent: 'slavic',
		match: { l1: ['bulgarian'] },
		summary: 'Lighter than Russian, with a strong “uh” vowel and blurred unstressed vowels.',
		cues: [
			cue('vowel', 'A strong “uh”', 'The neutral vowel is full and dark, and unstressed vowels blur toward it.', ['the', 'a', 'brother', 'also']),
			cue('final', 'Endings harden', '“bags” as “backs”, “frog” as “frock”.', ['bags', 'frog', 'bob', 'kids']),
			cue('stops', 'Little softening', 'Consonants stay hard before “ee”: no “nyeed”.', ['need', 'meet']),
		],
	},
	{
		id: 'macedonian', name: 'Macedonian', kind: 'accent', parent: 'slavic',
		match: { l1: ['macedonian'] },
		summary: 'Clear, unreduced vowels, with stress pulled toward the start of the word.',
		cues: [
			cue('rhythm', 'Stress pulled forward', 'Stress falls early in longer words, third syllable from the end.', ['wednesday', 'plastic', 'station']),
			cue('vowel', 'Clear vowels', 'Five clean vowels, each said in full, with no blurring.', ['also', 'maybe', 'brother']),
			cue('final', 'Endings harden', '“bags” as “backs”, “kids” as “kits”.', ['bags', 'kids', 'frog']),
		],
	},
	{
		id: 'serbo-croatian', name: 'Serbian, Croatian & Bosnian', kind: 'accent', parent: 'slavic',
		match: { l1: ['serbian', 'croatian', 'bosnian', 'montenegrin'] },
		summary: 'The Slavic accent whose endings stay voiced, with a melodic pitch.',
		cues: [
			cue('final', 'Endings stay voiced', '“bags”, “kids” and “frog” keep their voiced endings. Russian, Polish and Bulgarian speakers harden them.', ['bags', 'kids', 'frog', 'bob', 'big', 'red']),
			cue('rhythm', 'Melodic pitch', 'Pitch rises or falls on each stressed syllable.'),
			cue('vowel', 'Five clear vowels', 'No blurring of unstressed vowels.', ['also', 'maybe', 'brother']),
		],
	},

	/* Middle East */
	{
		id: 'middle-eastern', name: 'Middle Eastern', kind: 'family', parent: 'l2',
		match: { l1: ['arabic', 'farsi', 'dari', 'tajiki', 'turkish', 'hebrew', 'kurdish', 'azerbaijani', 'chaldean'] },
		summary: 'Arabic, Persian, Turkish, Hebrew: a rolled or throaty R and vowels that break up clusters.',
		cues: [
			cue('cluster', 'Clusters get broken up', 'A vowel is slipped in front of or inside a group of consonants: “Stella”, “spoons”, “plastic”, “three”.', ['stella', 'spoons', 'plastic', 'three', 'snow', 'small']),
			cue('r', 'A strong R', 'R is tapped, rolled or made in the throat, and sounded everywhere.', ['her', 'store', 'brother', 'three', 'red']),
		],
	},
	{
		id: 'arabic', name: 'Arabic', kind: 'accent', parent: 'middle-eastern',
		match: { l1: ['arabic'] },
		summary: 'P as B, V as F, a rolled R, and short I and E that trade places.',
		cues: [
			cue('stops', 'P becomes B', '“please” as “blease”, “peas” as “beas”, “plastic” as “blastic”, “scoop” as “scoob”.', ['please', 'peas', 'spoons', 'plastic', 'scoop']),
			cue('vw', 'V becomes F', '“five” as “fife”.', ['five']),
			cue('vowel', 'I and E trade places', '“six” toward “sex”, “big” toward “beg”, “red” toward “rid”.', ['six', 'big', 'kids', 'red', 'fresh']),
			cue('cluster', 'A vowel inside clusters', '“spoons” as “sipoons”, “plastic” as “bilastic”, “three” as “thiree”.', ['spoons', 'plastic', 'three', 'stella', 'snow', 'fresh']),
			cue('r', 'Rolled R, always sounded', 'A firm tap or trill, after vowels too.', ['her', 'store', 'for', 'brother', 'bring', 'three']),
			cue('ng', 'A hard G after NG', '“things” as “thing-gz”, “bring” as “bring-g”.', ['things', 'bring']),
		],
	},
	{
		id: 'arabic-gulf', name: 'Gulf Arabic', kind: 'variety', parent: 'arabic',
		match: { country: ['saudi arabia', 'united arab emirates', 'kuwait', 'qatar', 'bahrain', 'oman', 'yemen'] },
		summary: 'TH kept intact, and the strongest P as B.',
		cues: [
			cue('th', 'A good TH', 'Gulf dialects have TH, so “these”, “things” and “three” are usually right.', ['these', 'things', 'three', 'thick', 'the']),
			cue('stops', 'Strong P as B', '“blease”, “blastic”, “sboons”.', ['please', 'plastic', 'spoons']),
			cue('rhythm', 'A heavy, deliberate beat', 'Deep, emphatic consonants and a measured pace.'),
		],
	},
	{
		id: 'arabic-levant', name: 'Levant & Iraq', kind: 'variety', parent: 'arabic',
		match: { country: ['lebanon', 'jordan', 'syria', 'iraq', 'israel', 'palestine', 'west bank', 'gaza'] },
		summary: 'A lighter, more melodic accent. City speakers turn TH into S and Z.',
		cues: [
			cue('th', 'TH as S and Z', 'In Beirut, Damascus and Amman, “things” is “sings” and “these” is “zeez”. Iraqis usually keep TH.', ['things', 'these', 'three', 'the']),
			cue('stops', 'P is less of a problem', 'Iraqi Arabic has a P, so “please” and “peas” often come out right.', ['please', 'peas', 'plastic']),
			cue('rhythm', 'Lighter melody', 'Softer consonants and a more musical line than in the Gulf.'),
		],
	},
	{
		id: 'arabic-north-africa', name: 'North African Arabic', kind: 'variety', parent: 'arabic',
		match: { country: ['egypt', 'morocco', 'tunisia', 'libya', 'algeria', 'sudan'] },
		summary: 'Egyptians say S and Z for TH; Moroccans clip their vowels and handle clusters easily.',
		cues: [
			cue('th', 'Egypt: TH as S and Z', '“things” as “sings”, “these” as “zeez”, “three” as “sree”.', ['things', 'these', 'three', 'the']),
			cue('cluster', 'Morocco: clean clusters', 'Moroccan Arabic is full of clusters, so “spoons” and “plastic” get no extra vowel and short vowels are clipped.', ['spoons', 'plastic', 'stella']),
			cue('r', 'Morocco: sometimes a French R', 'French schooling can bring a throaty R and stress on the last syllable.', ['red', 'three', 'bring']),
		],
	},
	{
		id: 'persian', name: 'Persian', kind: 'accent', parent: 'middle-eastern',
		match: { l1: ['farsi', 'dari', 'tajiki'] },
		summary: 'A vowel before S-clusters like Spanish, W as V, and a good P and V unlike Arabic.',
		cues: [
			cue('cluster', '“eStella”, “pelastic”', 'An “e” before S-clusters (“espoons”, “estore”) and inside the others: “pelastic”, “bolu”, “teree”, “terain”.', ['stella', 'spoons', 'store', 'snow', 'small', 'plastic', 'blue', 'three', 'train']),
			cue('vw', 'W becomes V', '“we will” as “ve vill”, “Wednesday” as “Vednesday”.', ['we', 'will', 'with', 'wednesday']),
			cue('stops', 'P and V are fine', '“please” and “five” come out right. An Arabic speaker says “blease” and “fife”.', ['please', 'peas', 'five']),
			cue('vowel', 'A rounded “aw”', '“call”, “small” and “also”, and often “Bob” and “frog”, get a deep rounded vowel.', ['call', 'small', 'also', 'bob', 'frog']),
			cue('th', 'TH as T and D', '“things” as “tings”, “these” as “dese”.', ['things', 'these', 'three', 'the']),
			cue('rhythm', 'Stress on the last syllable', 'A gentle line that rises toward the end of each phrase.', ['stella', 'plastic', 'station']),
		],
	},
	{
		id: 'turkish', name: 'Turkish', kind: 'accent', parent: 'middle-eastern',
		match: { l1: ['turkish', 'azerbaijani'] },
		summary: 'A vowel slipped inside every cluster (“sipoons”), W as V, and hardened endings.',
		cues: [
			cue('cluster', 'A vowel inside the cluster', '“spoons” as “sipoons”, “snow” as “sinow”, “Stella” as “Sitella”, “plastic” as “pilastic”, “train” as “tiren”. Spanish and Persian put the vowel in front instead.', ['spoons', 'snow', 'stella', 'small', 'plastic', 'three', 'train', 'blue']),
			cue('vw', 'W becomes V', '“we will” as “ve vill”.', ['we', 'will', 'with', 'wednesday']),
			cue('final', 'Endings harden', '“Bob” as “Bop”, “bags” as “backs”, “red” as “ret”.', ['bob', 'bags', 'kids', 'red', 'big']),
			cue('r', 'A whispered R at the end', 'R is tapped, and at the end of a word it turns to a breathy hiss.', ['her', 'store', 'for', 'brother']),
			cue('rhythm', 'Flat and even', 'Level pitch with a light stress on the last syllable.'),
		],
	},
	{
		id: 'hebrew', name: 'Hebrew', kind: 'accent', parent: 'middle-eastern',
		match: { l1: ['hebrew'] },
		summary: 'A throaty R like French, five plain vowels and a direct, falling delivery.',
		cues: [
			cue('r', 'Throaty R', 'R is made at the back of the throat, and it is sounded after vowels too.', ['her', 'store', 'brother', 'bring', 'three', 'red', 'fresh']),
			cue('vowel', 'Five plain vowels', '“six” as “seeks”, “snack” as “snek”.', ['six', 'big', 'snack', 'bags']),
			cue('h', 'Weak H', '“her” has a faint H or none.', ['her']),
			cue('th', 'TH as T and D, or S and Z', '“these things” as “dese tings” or “zeez sings”.', ['these', 'things', 'three', 'the']),
			cue('rhythm', 'Direct and falling', 'Stress late in the word and a flat line that drops at the end.'),
		],
	},
	{
		id: 'kurdish', name: 'Kurdish', kind: 'accent', parent: 'middle-eastern',
		match: { l1: ['kurdish'] },
		summary: 'Near Persian, but with a native W.',
		cues: [
			cue('vw', 'A good W', '“we will” keeps its W. Persian and Turkish speakers say V.', ['we', 'will', 'with', 'wednesday']),
			cue('r', 'Rolled R', 'A firm trill.', ['red', 'three', 'bring', 'her']),
			cue('cluster', 'A vowel in clusters', '“spoons” and “plastic” pick up an extra vowel.', ['spoons', 'plastic', 'stella']),
		],
	},
	/* South Asia */
	{
		id: 'south-asian', name: 'South Asian', kind: 'family', parent: 'l2',
		minOnset: 0,
		match: { l1: ['hindi', 'urdu', 'bengali', 'sylheti', 'chittagonian', 'punjabi', 'gujarati', 'nepali', 'newari', 'tamil', 'telugu', 'malayalam', 'kannada', 'marathi', 'oriya', 'sinhala', 'sinhalese', 'konkani', 'sindhi', 'hindko', 'kashmiri', 'assamese', 'pashto'] },
		summary: 'India, Pakistan, Bangladesh, Nepal: T and D with the tongue curled back, and V and W as one sound.',
		cues: [
			cue('stops', 'Curled-back T and D', 'T and D are made with the tongue tip curled back against the roof of the mouth, giving a hollow, hard sound. This is the signature.', ['toy', 'train', 'station', 'stella', 'need', 'red', 'kids', 'wednesday', 'and']),
			cue('vw', 'V and W are one sound', '“five”, “we”, “will” and “Wednesday” share a sound halfway between V and W.', ['five', 'we', 'will', 'with', 'wednesday']),
			cue('th', 'TH against the teeth', '“things” and “three” start with a breathy T on the teeth; “these” and “brother” with a D.', ['things', 'thick', 'three', 'these', 'the', 'with', 'brother']),
			cue('vowel', 'Long pure vowels', '“snake”, “maybe” and “train” are a steady “eh”; “snow”, “go” and “also” a steady “oh”.', ['snake', 'maybe', 'train', 'snow', 'go', 'also']),
			cue('r', 'Tapped R, always sounded', 'R is a light tap and is pronounced after vowels.', ['her', 'store', 'for', 'brother']),
			cue('rhythm', 'Rising sing-song', 'Even syllables with pitch that rises on the stressed word.'),
		],
	},
	{
		id: 'hindi-urdu', name: 'Hindi & Urdu', kind: 'accent', parent: 'south-asian',
		match: { l1: ['hindi', 'urdu', 'hindko', 'sindhi'] },
		summary: 'The reference South Asian sound, often with a vowel before S-clusters.',
		cues: [
			cue('cluster', '“iStella”', 'A short “i” before S plus a consonant: “ispoons”, “ismall”, “istore”, “istation”.', ['stella', 'spoons', 'small', 'store', 'station', 'snake', 'snow']),
			cue('sib', 'Z toward J', 'Some Hindi speakers say “pleaj” and “cheej”. Urdu speakers keep the Z.', ['please', 'cheese', 'these', 'peas']),
			cue('vowel', 'A toward E', '“snack” and “bags” rise toward “snek” and “begs”.', ['snack', 'bags', 'plastic']),
		],
	},
	{
		id: 'bengali', name: 'Bengali', kind: 'accent', parent: 'south-asian',
		match: { l1: ['bengali', 'sylheti', 'chittagonian', 'assamese'] },
		summary: 'S toward SH, F and V as breathy P and B, and rounder vowels.',
		cues: [
			cue('sib', 'S becomes SH', '“six” as “shix”, “Stella” as “Shtella”, “small” as “shmall”, “also” as “olsho”.', ['six', 'stella', 'spoons', 'small', 'snow', 'snack', 'also']),
			cue('stops', 'F and V as PH and BH', '“five” as “phibe”, “fresh” as “phresh”, “frog” as “phrog”.', ['five', 'fresh', 'frog', 'from', 'for']),
			cue('sib', 'Z becomes J', '“please” as “pleej”, “cheese” as “cheej”, “these” as “deej”.', ['please', 'cheese', 'these', 'peas', 'bags']),
			cue('vowel', 'Rounder vowels', 'Short A rounds toward “aw”, and long and short vowels sound alike: “six” and “seeks”.', ['and', 'ask', 'six', 'kids']),
			cue('stops', 'Softer T and D', 'Less curled back than in Hindi.', ['toy', 'train', 'need']),
		],
	},
	{
		id: 'nepali', name: 'Nepali', kind: 'accent', parent: 'south-asian',
		match: { l1: ['nepali', 'newari'] },
		summary: 'SH flattens to S, F and V become PH and B, and the melody is level.',
		cues: [
			cue('sib', 'SH becomes S', '“she” as “see”, “fresh” as “fres”, “station” as “stesan”.', ['she', 'fresh', 'station']),
			cue('stops', 'F and V as PH and B', '“five” as “phibe”.', ['five', 'fresh', 'frog']),
			cue('sib', 'Z becomes J', '“please” as “pleej”.', ['please', 'cheese', 'these']),
			cue('rhythm', 'Level melody', 'Even and flat, with less rise than Hindi.'),
		],
	},
	{
		id: 'punjabi', name: 'Punjabi', kind: 'accent', parent: 'south-asian',
		match: { l1: ['punjabi'] },
		summary: 'A bouncing pitch from a tonal language, and “sa-” before S-clusters.',
		cues: [
			cue('rhythm', 'Bouncing pitch', 'Punjabi is tonal: pitch dips and climbs sharply on stressed syllables.'),
			cue('cluster', '“sa-poons”', 'The extra vowel goes after the S: “sapoons”, “satore”. Hindi speakers put it before: “ispoons”.', ['spoons', 'store', 'stella', 'small', 'station']),
			cue('stops', 'Heavy consonants', 'Strongly curled T and D, and consonants held long.', ['toy', 'train', 'need', 'red', 'kids']),
		],
	},
	{
		id: 'gujarati', name: 'Gujarati', kind: 'accent', parent: 'south-asian',
		match: { l1: ['gujarati'] },
		summary: 'A breathy voice, Z toward J, and F as a breathy P.',
		cues: [
			cue('sib', 'Z becomes J', '“please” as “pleej”, “cheese” as “cheej”.', ['please', 'cheese', 'these']),
			cue('stops', 'F as PH', '“five” as “phive”, “fresh” as “phresh”.', ['five', 'fresh', 'frog']),
			cue('rhythm', 'Breathy voice', 'A soft, murmured quality on many vowels.'),
		],
	},
	{
		id: 'dravidian', name: 'South Indian', kind: 'accent', parent: 'south-asian',
		match: { l1: ['tamil', 'telugu', 'malayalam', 'kannada'] },
		summary: 'Tamil, Telugu, Malayalam, Kannada: even L and N curl back, and the pace is fast and even.',
		cues: [
			cue('l', 'Curled-back L and N', 'L and N are also made with the tongue curled back.', ['stella', 'call', 'small', 'snake', 'need', 'plastic']),
			cue('final', 'An added “u”', 'A short “u” follows a final consonant: “and-u”, “big-u”, “Bob-u”.', ['and', 'big', 'bob', 'frog', 'red']),
			cue('vowel', 'A “y” or “w” glides in', 'A word starting with a vowel can pick up a glide: “ask” and “and” with a faint “y”, “also” with a faint “w”.', ['ask', 'and', 'at', 'also']),
			cue('rhythm', 'Fast and even', 'Quick, staccato syllables of equal length.'),
		],
	},
	{
		id: 'pashto', name: 'Pashto', kind: 'accent', parent: 'south-asian',
		match: { l1: ['pashto'] },
		summary: 'Afghanistan and north-west Pakistan: F as P, with curled-back T and D.',
		cues: [
			cue('stops', 'F becomes P', '“five” as “pive”, “fresh” as “presh”, “frog” as “prog”.', ['five', 'fresh', 'frog', 'from', 'for']),
			cue('stops', 'Curled-back T and D', 'T and D are made with the tongue tip curled back, as in Hindi.', ['toy', 'train', 'need', 'red']),
			cue('th', 'TH as T and D', '“things” as “tings”.', ['things', 'these', 'three']),
		],
	},

	/* East Asia */
	{
		id: 'east-asian', name: 'East Asian', kind: 'family', parent: 'l2',
		match: { l1: ['mandarin', 'cantonese', 'taiwanese', 'xiang', 'wu', 'hakka', 'gan', 'teochew', 'min nan', 'shanghainese', 'japanese', 'korean'] },
		summary: 'Chinese, Japanese, Korean: syllables delivered one at a time. L and R sort the three apart.',
		cues: [
			cue('rhythm', 'Syllable by syllable', 'Each syllable has similar length and its own pitch, and words do not run together.'),
			cue('l', 'L and R', 'Each language handles L and R differently, so “Stella”, “red”, “bring” and “call” are the words to compare.', ['stella', 'red', 'bring', 'call', 'fresh', 'frog', 'please']),
			cue('final', 'Weak endings', 'Consonants at the end of a word are dropped, clipped or given a vowel.', ['big', 'frog', 'kids', 'slabs', 'bags', 'snack']),
		],
	},
	{
		id: 'chinese', name: 'Chinese', kind: 'accent', parent: 'east-asian',
		match: { l1: ['mandarin', 'cantonese', 'taiwanese', 'xiang', 'wu', 'hakka', 'gan', 'teochew', 'min nan', 'shanghainese'] },
		summary: 'Tonal, choppy syllables, with dropped endings and TH as S.',
		cues: [
			cue('final', 'Endings drop', 'Final consonants disappear or weaken: “big” as “bi”, “frog” as “fro”, “need” as “nee”, “and” as “an”.', ['big', 'frog', 'need', 'and', 'kids', 'slabs', 'bags']),
			cue('th', 'TH as S and Z', '“things” as “sings”, “thick” as “sick”, “three” as “sree”, “these” as “zeez”.', ['things', 'thick', 'three', 'these', 'the', 'with']),
			cue('l', 'Final L becomes “o”', '“call” as “caw”, “small” as “smaw”, “will” as “wiw”.', ['call', 'small', 'will']),
			cue('rhythm', 'A tone on each syllable', 'Every syllable carries its own pitch, giving a choppy, stepped line.'),
		],
	},
	{
		id: 'mandarin', name: 'Mandarin', kind: 'accent', parent: 'chinese',
		match: { l1: ['mandarin', 'xiang', 'wu', 'gan', 'shanghainese'] },
		summary: 'Endings dropped, TH as S, V as W, and in the north a strongly curled R.',
		cues: [
			cue('vw', 'V becomes W', '“five” ends in a W or in nothing: “fi-w”.', ['five']),
			cue('r', 'A curled R after vowels', 'Northern speakers have their own R, so “her”, “store” and “brother” are strongly curled.', ['her', 'store', 'for', 'brother']),
			cue('ng', 'N and NG swap', '“things” as “thins”, “bring” as “brin”.', ['things', 'bring']),
			cue('l', 'N and L swap', 'Speakers from the south and centre say “need” as “leed” and “snow” as “slow”.', ['need', 'snow', 'snake']),
			cue('vowel', 'A toward E', '“snack” as “snek”, “bags” as “begs”.', ['snack', 'bags']),
		],
	},
	{
		id: 'mandarin-mainland', name: 'Mandarin (Mainland China)', kind: 'variety', parent: 'mandarin',
		match: { country: ['china'] },
		summary: 'A curled R and clear SH, CH and S.',
		cues: [
			cue('r', 'Curled R', '“her”, “store” and “brother” end in a heavy R, most of all in Beijing and the north.', ['her', 'store', 'for', 'brother']),
			cue('sib', 'SH and S stay apart', '“she” and “fresh” have a clear SH; “six” and “snow” a clear S.', ['she', 'fresh', 'six', 'snow']),
		],
	},
	{
		id: 'mandarin-taiwan', name: 'Mandarin (Taiwan)', kind: 'variety', parent: 'mandarin',
		match: { country: ['taiwan'] },
		summary: 'No curled R, SH flattened to S, and a lighter, softer line.',
		cues: [
			cue('r', 'No R after vowels', '“her”, “store” and “brother” end without an R.', ['her', 'store', 'for', 'brother']),
			cue('sib', 'SH becomes S', '“she” as “see”, “fresh” as “fres”, “station” as “stasion”.', ['she', 'fresh', 'station', 'cheese']),
			cue('stops', 'F toward HW', 'Speakers with Taiwanese Hokkien at home may say “five” as “hwive”.', ['five', 'fresh', 'frog', 'from']),
			cue('rhythm', 'A softer melody', 'Lighter and gentler than the mainland north.'),
		],
	},
	{
		id: 'cantonese', name: 'Cantonese', kind: 'accent', parent: 'chinese',
		minOnset: 0,
		match: { l1: ['cantonese'] },
		summary: 'Endings clipped short, R as L or W, N as L, and British-style vowels.',
		cues: [
			cue('final', 'Clipped endings', 'A final P, T or K is cut off without release: “thick”, “snack”, “big”, “meet” and “red” stop dead.', ['thick', 'snack', 'big', 'frog', 'bob', 'meet', 'red', 'at']),
			cue('l', 'R becomes L or W', '“red” as “wed”, “bring” as “bling”, “fresh” as “flesh”, “frog” as “fog”, “train” as “chain”.', ['red', 'bring', 'fresh', 'frog', 'three', 'train']),
			cue('l', 'N becomes L', '“need” as “leed”, “snow” as “slow”, “snake” as “slake”.', ['need', 'snow', 'snake', 'snack']),
			cue('th', 'TH as F and D', '“things” as “fings”, “three” as “free”, “thick” as “fick”.', ['things', 'three', 'thick', 'these', 'the']),
			cue('sib', 'Z as S, SH as S', '“please” and “cheese” end in S; “she” as “see”.', ['please', 'cheese', 'peas', 'she', 'fresh']),
			cue('r', 'No R after vowels', 'Hong Kong English follows British English: “her” and “store” have no R, and “ask” is “ahsk”.', ['her', 'store', 'brother', 'ask']),
		],
	},
	{
		id: 'japanese', name: 'Japanese', kind: 'accent', parent: 'east-asian',
		match: { l1: ['japanese'] },
		summary: 'L and R merged into one tap, a vowel after every consonant, and a flat even line.',
		cues: [
			cue('l', 'L and R are one tap', '“Stella” as “Sutera”, “please” as “purizu”, “blue” as “buru”, “call” as “koru”.', ['stella', 'please', 'blue', 'call', 'slabs', 'plastic', 'small', 'will', 'red', 'bring']),
			cue('cluster', 'A vowel after each consonant', '“snack” as “su-na-kku”, “big” as “bi-ggu”, “frog” as “fu-ro-ggu”, “and” as “an-do”.', ['snack', 'big', 'frog', 'and', 'kids', 'stella', 'spoons', 'snow']),
			cue('th', 'TH as S and Z', '“things” as “sings”, “thick” as “sick”, “these” as “zeez”, “brother” as “buraza”.', ['things', 'thick', 'three', 'these', 'the', 'brother']),
			cue('vw', 'V becomes B, F is blown', '“five” as “faibu”, with a soft F made by blowing through both lips.', ['five', 'fresh', 'frog', 'from', 'for']),
			cue('sib', '“si” becomes “shi”', '“six” as “shikkusu”.', ['six']),
			cue('rhythm', 'Flat and even', 'Equal beats with small steps in pitch and almost no stress.'),
		],
	},
	{
		id: 'korean', name: 'Korean', kind: 'accent', parent: 'east-asian',
		match: { l1: ['korean'] },
		summary: 'F as P, V as B, Z as J, and B that hardens to P at the start of a word.',
		cues: [
			cue('stops', 'F becomes P, V becomes B', '“five” as “pibe”, “fresh” as “presh”, “frog” as “prog”, “for” as “por”.', ['five', 'fresh', 'frog', 'from', 'for']),
			cue('sib', 'Z becomes J', '“please” as “pleej”, “cheese” as “cheej”, “these” as “deej”.', ['please', 'cheese', 'these', 'peas']),
			cue('stops', 'B hardens to P', 'B, D and G at the start of a word lose their voice: “Bob” toward “Pop”, “big” toward “pig”, “bags” toward “pags”.', ['bob', 'big', 'bags', 'bring', 'blue']),
			cue('final', 'An added “uh”', 'A short “uh” follows some endings: “cheese-uh”, “snake-uh”, “fresh-ee”.', ['cheese', 'please', 'snake', 'fresh', 'kids']),
			cue('l', 'A clear final L', 'L at the end is strong and light: “call”, “small”, “will”. Between vowels L and R merge into a tap.', ['call', 'small', 'will', 'stella']),
			cue('rhythm', 'Flat, with a long last syllable', 'Even syllables and a drawn-out rise or fall at the end of each phrase.'),
		],
	},
	{
		id: 'mongolian', name: 'Mongolian', kind: 'accent', parent: 'l2',
		match: { l1: ['mongolian'] },
		summary: 'A rolled R, a breathy hissing L, and stress on the first syllable.',
		cues: [
			cue('l', 'A hissing L', 'L is made with air escaping past the tongue, close to “hl” or “shl”.', ['please', 'call', 'small', 'blue', 'stella']),
			cue('r', 'Rolled R', 'A firm trill, sounded after vowels.', ['her', 'store', 'red', 'three', 'bring']),
			cue('rhythm', 'First-syllable stress', 'Stress on the first syllable, with later vowels clipped short.', ['wednesday', 'plastic', 'station']),
		],
	},

	/* Southeast Asia */
	{
		id: 'southeast-asian', name: 'Southeast Asian', kind: 'family', parent: 'l2',
		match: { l1: ['vietnamese', 'thai', 'lao', 'khmer', 'tagalog', 'filipino', 'cebuano', 'ilonggo', 'hiligaynon', 'indonesian', 'malay', 'sundanese', 'javanese', 'burmese', 'hmong'] },
		summary: 'Vietnamese, Thai, Filipino, Indonesian: ends of words go missing and every syllable is short.',
		cues: [
			cue('final', 'Missing endings', 'Final consonants, and above all final clusters, are dropped or cut short: “six” as “sik”, “kids” as “kit”, “things” as “ting”.', ['six', 'kids', 'things', 'slabs', 'bags', 'five']),
			cue('th', 'TH as T and D', '“things” as “tings”, “these” as “dese”, “three” as “tree”.', ['things', 'these', 'three', 'thick', 'the', 'with']),
			cue('rhythm', 'Short, separate syllables', 'Each syllable is brief and stands alone.'),
		],
	},
	{
		id: 'vietnamese', name: 'Vietnamese', kind: 'accent', parent: 'southeast-asian',
		match: { l1: ['vietnamese'] },
		summary: 'The ends of words vanish, final L turns into N, and every syllable has its own tone.',
		cues: [
			cue('final', 'Ends of words vanish', '“six” as “sik”, “five” as “fi”, “please” as “plea”, “kids” as “kit”, “snake” as “sney”.', ['six', 'five', 'please', 'slabs', 'kids', 'things', 'snake', 'cheese', 'peas']),
			cue('l', 'Final L becomes N', '“call” as “cawn”, “small” as “smawn”, “will” as “win”.', ['call', 'small', 'will']),
			cue('stops', 'P at the start toward B', 'Vietnamese has no P at the start of a word: “please” as “blease”, “peas” as “bea”.', ['please', 'peas', 'plastic']),
			cue('cluster', 'TR as CH', '“train” as “chain”, “three” as “chee”.', ['train', 'three']),
			cue('rhythm', 'A tone on each syllable', 'Short, clipped syllables, each with its own pitch, and no linking between words.'),
		],
	},
	{
		id: 'thai', name: 'Thai', kind: 'accent', parent: 'southeast-asian',
		match: { l1: ['thai', 'lao'] },
		summary: 'R as L, endings reduced to P, T, K or N, “sa-” before S-clusters, and stress on the last syllable.',
		cues: [
			cue('l', 'R becomes L, or drops', '“red” as “led”, “bring” as “bing”, “fresh” as “fet”, “three” as “tee”, “frog” as “fog”, “blue” as “boo”.', ['red', 'bring', 'fresh', 'three', 'train', 'frog', 'blue', 'plastic']),
			cue('final', 'Endings reduced', 'Only a few sounds can end a Thai word: “call” as “cawn”, “fresh” as “fret”, “cheese” as “cheet”, “bags” as “bak”.', ['call', 'small', 'will', 'fresh', 'cheese', 'bags', 'bob', 'six']),
			cue('cluster', '“sa-poon”', 'A vowel after the S: “sa-poon”, “sa-now”, “sa-tella”, “sa-nack”, “sa-mall”.', ['spoons', 'snow', 'stella', 'snack', 'small', 'snake', 'scoop', 'store', 'station']),
			cue('sib', 'SH becomes CH', '“she” as “chee”, “station” as “stay-chan”.', ['she', 'station', 'fresh']),
			cue('rhythm', 'Stress on the last syllable', 'The last syllable of each word is long and carries a rise or fall: “Stel-LA”, “plas-TIC”.', ['stella', 'plastic', 'station', 'wednesday']),
		],
	},
	{
		id: 'filipino', name: 'Filipino', kind: 'accent', parent: 'southeast-asian',
		minOnset: 0,
		match: { l1: ['tagalog', 'filipino', 'cebuano', 'ilonggo', 'hiligaynon'] },
		summary: 'American-style R, but tapped; F as P, V as B, and open “ah” vowels.',
		cues: [
			cue('stops', 'F as P, V as B', '“five” as “pibe”, “fresh” as “presh”, “frog” as “prog”. Younger speakers often avoid it.', ['five', 'fresh', 'frog', 'from', 'for']),
			cue('r', 'Tapped R, always sounded', 'R is pronounced everywhere as in American English, but with a tap or short roll.', ['her', 'store', 'for', 'brother', 'red', 'three']),
			cue('vowel', 'Open “ah”', '“snack”, “bags”, “plastic” and “ask” have a wide “ah”: “snahk”, “bahgs”.', ['snack', 'bags', 'plastic', 'ask', 'slabs']),
			cue('th', 'TH as T and D', '“things” as “tings”, “these” as “dese”, “brother” as “brader”.', ['things', 'these', 'three', 'with', 'brother']),
			cue('sib', 'Z becomes S', '“please” as “pleass”, “cheese” as “chiss”.', ['please', 'cheese', 'these', 'peas']),
			cue('rhythm', 'Crisp and even', 'Clean, evenly timed syllables with no puff of air on P, T and K.', ['please', 'call', 'toy']),
		],
	},
	{
		id: 'indonesian-malay', name: 'Indonesian & Malay', kind: 'accent', parent: 'southeast-asian',
		minOnset: 0,
		match: { l1: ['indonesian', 'malay', 'sundanese', 'javanese'] },
		summary: 'Final stops cut off in the throat, F and V toward P, and a rolled R.',
		cues: [
			cue('final', 'Endings cut in the throat', 'A final P, T, K, B, D or G becomes a catch in the throat: “big”, “snack”, “frog”, “Bob”, “red”.', ['big', 'snack', 'frog', 'bob', 'thick', 'red']),
			cue('stops', 'F and V toward P', '“five” as “pife” or “faif”.', ['five', 'fresh', 'frog']),
			cue('r', 'Rolled R', 'Indonesians roll every R. Malaysians often follow British English and drop it after vowels.', ['her', 'store', 'red', 'three', 'bring']),
			cue('sib', 'SH as S, Z as S or J', '“she” as “see”, “please” as “pleass”.', ['she', 'fresh', 'please', 'cheese']),
			cue('rhythm', 'Even, with a long last syllable', 'Flat stress and a stretched final syllable.'),
		],
	},

	/* Africa */
	{
		id: 'african', name: 'African', kind: 'family', parent: 'l2',
		minOnset: 0,
		match: { country: [...AFRICA_WEST, ...AFRICA_HORN, ...AFRICA_EAST, ...AFRICA_OTHER], notL1: COLONIAL_L1 },
		summary: 'West and East Africa: a few pure vowels, TH as T and D, and every syllable at full weight.',
		cues: [
			cue('vowel', 'A few pure vowels', '“her” as “heh” or “ha”, “brother” as “broda”, “snake” with a steady “eh”, “snow” with a steady “oh”.', ['her', 'brother', 'snake', 'maybe', 'train', 'snow', 'go']),
			cue('th', 'TH as T and D', '“things” as “tings”, “these” as “dese”, “three” as “tree”.', ['things', 'these', 'three', 'with', 'brother', 'the']),
			cue('rhythm', 'Full weight throughout', 'No syllable is squashed, and pitch moves in steps like a tone language.', ['to', 'of', 'and', 'for']),
		],
	},
	{
		id: 'west-african', name: 'West African', kind: 'accent', parent: 'african',
		match: { country: AFRICA_WEST },
		summary: 'Nigeria, Ghana, Sierra Leone: no R after vowels, open “ah” vowels and a stepped, tonal pitch.',
		cues: [
			cue('r', 'No R after a vowel', '“store” as “sto”, “for” as “fo”, “brother” as “broda”.', ['store', 'for', 'her', 'brother']),
			cue('vowel', 'Open “ah”', '“snack”, “bags”, “ask” and “plastic” all have a wide “ah”, and “six” sounds like “seeks”.', ['snack', 'bags', 'ask', 'plastic', 'six']),
			cue('final', 'Trimmed final clusters', '“kids” as “kid”, “things” as “ting”, “slabs” as “slab”.', ['kids', 'things', 'slabs', 'bags']),
			cue('rhythm', 'Stepped, tonal pitch', 'High and low pitches alternate from syllable to syllable.'),
		],
	},
	{
		id: 'ethiopian-eritrean', name: 'Ethiopian & Eritrean', kind: 'accent', parent: 'african',
		match: { country: AFRICA_HORN },
		summary: 'Amharic and Tigrinya: a rolled R, a vowel slipped into clusters, and doubled consonants.',
		cues: [
			cue('r', 'Rolled R, always sounded', 'A clear trill, after vowels too. West and East African speakers usually drop that R.', ['her', 'store', 'for', 'brother', 'three', 'red']),
			cue('cluster', 'A vowel in clusters', '“spoons” as “sipoons” or “ispoons”, “plastic” as “pilastic”, “three” as “tiree”.', ['spoons', 'stella', 'plastic', 'three', 'snack', 'small']),
			cue('th', 'TH as S and Z, or T and D', '“these” as “zeez”, “things” as “sings”.', ['these', 'things', 'three', 'the']),
			cue('stops', 'Sharp, popping consonants', 'P, T and K can come out with a hard pop, and middle consonants are held long.', ['please', 'toy', 'call', 'kids', 'stella']),
		],
	},
	{
		id: 'east-african', name: 'East African', kind: 'accent', parent: 'african',
		match: { country: AFRICA_EAST },
		summary: 'Kenya, Uganda, Tanzania: five pure vowels, L and R that swap, and a calm even pace.',
		cues: [
			cue('vowel', 'Five pure vowels', '“her” as “ha”, “brother” as “bratha”, “six” as “seeks”, “call” as “col”.', ['her', 'brother', 'six', 'call', 'small', 'snack']),
			cue('l', 'L and R swap', 'Speakers of Kikuyu and other Bantu languages may say “red” as “led”, “please” as “prease”, “frog” as “flog”.', ['red', 'please', 'plastic', 'frog', 'bring', 'stella']),
			cue('final', 'An added vowel', 'A small vowel after a final consonant: “big-i”, “and-i”.', ['big', 'and', 'bob', 'frog']),
			cue('sib', 'SH and S swap', '“she” as “see”, “fresh” as “fres”, or “cheese” as “sheese”.', ['she', 'fresh', 'cheese']),
			cue('rhythm', 'Calm and even', 'A measured pace with stress on the second-to-last syllable.'),
		],
	},
];

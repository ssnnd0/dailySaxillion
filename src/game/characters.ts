import staffData from '../data/staffCharacters.json';
import looksData from '../data/characterLooks.json';
import { drawOtto, drawPerson, type PersonLook } from './sprites';

export type BuiltinCharacterId =
  | 'otto'
  | 'stroud'
  | 'greer'
  | 'amico'
  | 'ragone'
  | 'english'
  | 'cabelus'
  | 'hertzler';

/** Built-in ids plus any staff id defined in src/data/staffCharacters.json */
export type CharacterId = BuiltinCharacterId | (string & {});

export interface PlayableCharacter {
  id: CharacterId;
  name: string;
  shortName: string;
  role: string;
  era: string;
  quip: string;
  accentHex: string;
  accessoryLabel: string;
}

export type StaffLook = PersonLook;

interface StaffCharacter extends PlayableCharacter {
  look: StaffLook;
}

const STAFF_CHARACTERS = (staffData.characters as StaffCharacter[]);
const STAFF_BY_ID = new Map(STAFF_CHARACTERS.map((c) => [c.id, c]));

export const CHARACTER_STORAGE_KEY = 'saxillion_character_id';

const BUILTIN_CHARACTERS: PlayableCharacter[] = [
  {
    id: 'otto',
    name: 'Otto the Saxon',
    shortName: 'Otto',
    role: 'School Mascot',
    era: '1965–Present',
    quip: 'Hail Saxons! Rarer answers run farther.',
    accentHex: '#fde047',
    accessoryLabel: 'Winged Helmet & Gold Cape',
  },
  {
    id: 'stroud',
    name: 'Lawrence Stroud',
    shortName: 'Principal Stroud',
    role: 'Principal',
    era: '2024–Present',
    quip: 'Every yard counts.',
    accentHex: '#38bdf8',
    accessoryLabel: 'Navy Blazer & Saxon Tie',
  },
  {
    id: 'greer',
    name: 'Kimberly Greer',
    shortName: 'Principal Greer',
    role: 'Past Principal',
    era: '2018–2024',
    quip: 'Every hallway clue counts.',
    accentHex: '#34d399',
    accessoryLabel: 'Emerald Jacket & Gold Lanyard',
  },
  {
    id: 'amico',
    name: 'Fred Amico',
    shortName: 'Principal Amico',
    role: 'Past Principal',
    era: '2015–2018',
    quip: 'Check the Langley Hall atrium!',
    accentHex: '#a7f3d0',
    accessoryLabel: 'Charcoal Coat & Striped Tie',
  },
  {
    id: 'ragone',
    name: 'Matt Ragone',
    shortName: 'Dr. Ragone',
    role: 'Past Principal',
    era: '2008–2014',
    quip: 'Six years of Saxon lore!',
    accentHex: '#fb923c',
    accessoryLabel: 'Saxon Gold Vest & Crisp Shirt',
  },
  {
    id: 'english',
    name: 'John English',
    shortName: 'Dr. English',
    role: 'Past Principal',
    era: '1990s',
    quip: 'Old-school 90s archives await.',
    accentHex: '#facc15',
    accessoryLabel: 'Classic Tweed & Spectacles',
  },
  {
    id: 'cabelus',
    name: 'Thomas Cabelus',
    shortName: 'Principal Cabelus',
    role: 'Past Principal',
    era: '1971–1980',
    quip: 'Straight from the 70s Saxon yearbook!',
    accentHex: '#c084fc',
    accessoryLabel: '1970s Wide-Lapel Suit & Whistle',
  },
  {
    id: 'hertzler',
    name: 'Elam K. Hertzler',
    shortName: 'Principal Hertzler',
    role: 'Founding Principal',
    era: '1965–1971',
    quip: "Opened 6520 Georgetown Pike in '65!",
    accentHex: '#eab308',
    accessoryLabel: '1965 Heritage Suit & Conductor Baton',
  },
];

export const CHARACTERS: PlayableCharacter[] = [
  ...BUILTIN_CHARACTERS,
  ...STAFF_CHARACTERS.map(({ look: _look, ...c }) => c),
];

export function getCharacterById(id: string | null | undefined): PlayableCharacter {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}

const BUILTIN_LOOKS = looksData.looks as unknown as Record<string, PersonLook>;

export interface DrawCharacterOpts {
  moving?: boolean;
  ball?: boolean;
  shadow?: boolean;
  alpha?: number;
}

/**
 * Draws any playable character centred on (cx, cy). Sprites are about 28 wide and 40 tall;
 * feet land 18px below cy. `boost` speeds up the run cycle and adds a gold glow.
 */
export function drawPixelCharacter(
  ctx: CanvasRenderingContext2D,
  charId: CharacterId,
  cx: number,
  cy: number,
  timeSec: number,
  boost: number,
  _isTitle: boolean,
  scale = 1,
  opts: DrawCharacterOpts = {},
): void {
  const base = { cx, cy, t: timeSec, boost, scale, ...opts };
  if (charId === 'otto') {
    drawOtto(ctx, base);
    return;
  }
  const staff = STAFF_BY_ID.get(charId);
  const look = staff?.look ?? BUILTIN_LOOKS[charId];
  if (!look) {
    drawOtto(ctx, base);
    return;
  }
  drawPerson(ctx, look, base);
}

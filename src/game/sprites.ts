/**
 * Detailed pixel-art people for Saxillion.
 * Every sprite is drawn from a small "look" description onto a ~28x38 pixel grid,
 * with a 1px outline, two-tone shading, a face (brows, eyes, nose, mouth) and a
 * four-frame run cycle. Coordinates are relative to the sprite centre; feet land at y = +18.
 */

export type HairStyle = 'bald' | 'balding' | 'short' | 'swept' | 'bob' | 'long';
export type Outfit =
  | 'suit'
  | 'blazer'
  | 'vest'
  | 'tweed'
  | 'wide70'
  | 'heritage'
  | 'jacket'
  | 'floral';

export interface PersonLook {
  outfit: Outfit | string;
  skin: string;
  hairStyle: HairStyle | string;
  hair: string;
  glasses: string | null;
  beard: string | null;
  mustache?: string | null;
  suit: string;
  suitTrim: string;
  pants: string;
  shirt: string;
  tie: { color: string; accent: string; pattern: 'solid' | 'stripe' | 'dots' } | null;
  lapel?: 'narrow' | 'normal' | 'wide';
  pocketSquare?: string | null;
  accessory?: 'lanyard' | 'whistle' | 'baton' | null;
  vest?: string | null;
  buttons?: string | null;
}

export interface DrawOpts {
  cx: number;
  cy: number;
  t: number;
  boost?: number;
  scale?: number;
  moving?: boolean;
  ball?: boolean;
  shadow?: boolean;
  alpha?: number;
}

type Op = [number, number, number, number, string, boolean?];

const OUTLINE = '#07100a';

export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt)));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

interface Pose {
  bob: number;
  liftL: number; // how far the left foot is raised
  liftR: number;
  armL: number; // vertical offset of the left arm (negative = raised)
  armR: number;
}

function getPose(t: number, moving: boolean, boost: number): Pose {
  if (!moving) {
    const breathe = Math.sin(t * 2.6) > 0.35 ? 1 : 0;
    return { bob: breathe ? 0 : 0, liftL: 0, liftR: 0, armL: breathe ? 0 : 0, armR: 0 };
  }
  const rate = boost > 0.1 ? 14 : 10;
  const f = Math.floor(t * rate) % 4;
  return [
    { bob: -1, liftL: 3, liftR: 0, armL: -2, armR: 1 },
    { bob: 0, liftL: 0, liftR: 0, armL: 0, armR: 0 },
    { bob: -1, liftL: 0, liftR: 3, armL: 1, armR: -2 },
    { bob: 0, liftL: 0, liftR: 0, armL: 0, armR: 0 },
  ][f];
}

function legs(ops: Op[], pants: string, shoe: string, pose: Pose, cuff?: string | null) {
  const pantsD = shade(pants, -22);
  const pantsL = shade(pants, 14);
  const draw = (x0: number, lift: number, right: boolean) => {
    const top = 7;
    const kneeEnd = lift ? 11 : 11;
    ops.push([x0, top, 5, 4, right ? pantsD : pants]); // thigh
    ops.push([x0 + 2, top, 1, 4, pantsL]); // crease
    const shinLen = lift ? 3 : 4;
    ops.push([x0 + (lift ? 1 : 0), kneeEnd, 5 - (lift ? 1 : 0), shinLen, right ? pantsD : pants]);
    if (cuff) ops.push([x0 + (lift ? 1 : 0), kneeEnd + shinLen - 1, 5 - (lift ? 1 : 0), 1, cuff]);
    const sy = kneeEnd + shinLen - lift * 0 + (lift ? 0 : 0);
    ops.push([x0 - 1, sy, 7, 3, shoe]); // shoe
    ops.push([x0, sy, 3, 1, shade(shoe, 40)]); // shoe highlight
    ops.push([x0 - 1, sy + 3, 7, 1, shade(shoe, -30)]); // sole
  };
  // lifted leg is drawn higher by shrinking nothing and shifting the whole lower leg up
  const dl = pose.liftL;
  const dr = pose.liftR;
  const shiftOps = (fn: () => void, up: number) => {
    const start = ops.length;
    fn();
    if (up) for (let i = start; i < ops.length; i++) if (ops[i][1] >= 11) ops[i][1] -= up;
  };
  shiftOps(() => draw(-6, dl, false), dl);
  shiftOps(() => draw(1, dr, true), dr);
}

function arms(
  ops: Op[],
  sleeve: string,
  cuff: string | null,
  skin: string,
  pose: Pose,
  extra?: (x: number, yHand: number, left: boolean) => void,
) {
  const sleeveD = shade(sleeve, -24);
  const left = (lift: number) => {
    ops.push([-13, -4 + lift, 4, 9, sleeve]);
    ops.push([-13, -4 + lift, 1, 9, shade(sleeve, 16)]);
    if (cuff) ops.push([-13, 5 + lift, 4, 1, cuff]);
    ops.push([-13, 6 + lift, 4, 3, skin]);
    ops.push([-13, 8 + lift, 4, 1, shade(skin, -26)]);
    extra?.(-13, 6 + lift, true);
  };
  const right = (lift: number) => {
    ops.push([9, -4 + lift, 4, 9, sleeveD]);
    if (cuff) ops.push([9, 5 + lift, 4, 1, cuff]);
    ops.push([9, 6 + lift, 4, 3, skin]);
    ops.push([9, 8 + lift, 4, 1, shade(skin, -26)]);
    extra?.(9, 6 + lift, false);
  };
  left(pose.armL);
  right(pose.armR);
}

function drawHairBack(ops: Op[], look: PersonLook) {
  const h = look.hair;
  if (look.hairStyle === 'long') {
    ops.push([-8, -17, 16, 17, shade(h, -14)]);
    for (let y = -14; y < -1; y += 3) ops.push([-8, y, 1, 2, shade(h, 22)]);
  } else if (look.hairStyle === 'bob') {
    ops.push([-7, -17, 14, 11, shade(h, -14)]);
  }
}

function drawHead(ops: Op[], look: PersonLook) {
  const s = look.skin;
  const sd = shade(s, -30);
  const sl = shade(s, 16);
  const h = look.hair;
  const hd = shade(h, -26);
  const hl = shade(h, 30);

  // neck + ears
  ops.push([-3, -7, 6, 3, sd]);
  ops.push([-7, -13, 1, 3, sd]);
  ops.push([6, -13, 1, 3, sd]);
  ops.push([-7, -12, 1, 1, shade(s, -50)]);
  ops.push([6, -12, 1, 1, shade(s, -50)]);
  // face
  ops.push([-6, -16, 12, 9, s]);
  ops.push([-5, -7, 10, 1, s]);
  ops.push([-4, -6, 8, 1, sd]);
  ops.push([4, -15, 2, 8, sd]); // shadow side
  ops.push([-4, -16, 4, 1, sl]); // forehead light

  // hair
  switch (look.hairStyle) {
    case 'bald':
      ops.push([-5, -18, 10, 2, s]);
      ops.push([-4, -19, 8, 1, s]);
      ops.push([-3, -18, 3, 1, sl]);
      ops.push([-6, -15, 1, 3, hd]); // faint side stubble
      ops.push([5, -15, 1, 3, hd]);
      break;
    case 'balding':
      ops.push([-5, -18, 10, 2, s]);
      ops.push([-4, -19, 8, 1, s]);
      ops.push([-3, -18, 3, 1, sl]);
      ops.push([-7, -16, 3, 6, h]);
      ops.push([4, -16, 3, 6, hd]);
      ops.push([-5, -17, 3, 1, h]);
      ops.push([2, -17, 3, 1, hd]);
      break;
    case 'short':
      ops.push([-6, -20, 12, 5, h]);
      ops.push([-5, -21, 10, 1, h]);
      ops.push([-7, -16, 2, 5, h]);
      ops.push([5, -16, 2, 5, hd]);
      ops.push([-3, -20, 4, 1, hl]);
      ops.push([-2, -18, 1, 1, hd]);
      ops.push([1, -19, 1, 1, hd]);
      break;
    case 'swept':
      ops.push([-6, -20, 12, 5, h]);
      ops.push([-5, -21, 10, 1, h]);
      ops.push([-7, -16, 2, 4, h]);
      ops.push([5, -16, 2, 4, hd]);
      ops.push([-6, -16, 7, 1, hl]);
      ops.push([-4, -20, 5, 1, hl]);
      ops.push([1, -17, 5, 1, hd]);
      break;
    case 'bob':
      ops.push([-7, -20, 14, 5, h]);
      ops.push([-6, -21, 12, 1, h]);
      ops.push([-8, -16, 3, 10, h]);
      ops.push([5, -16, 3, 10, hd]);
      ops.push([-6, -16, 8, 2, h]);
      ops.push([-3, -20, 5, 1, hl]);
      ops.push([-8, -12, 1, 2, hl]);
      break;
    case 'long':
      ops.push([-7, -20, 14, 5, h]);
      ops.push([-6, -21, 12, 1, h]);
      ops.push([-8, -16, 3, 15, h]);
      ops.push([5, -16, 3, 15, hd]);
      ops.push([-6, -16, 9, 2, h]);
      ops.push([-3, -20, 5, 1, hl]);
      for (let y = -15; y < -2; y += 3) ops.push([-8, y, 1, 2, hl]);
      break;
    default:
      break;
  }

  // brows, eyes, nose, mouth
  const brow = look.hairStyle === 'bald' || look.hairStyle === 'balding' ? shade(h, -10) : hd;
  ops.push([-5, -14, 3, 1, brow]);
  ops.push([1, -14, 3, 1, brow]);
  ops.push([-4, -12, 2, 2, '#ffffff']);
  ops.push([2, -12, 2, 2, '#ffffff']);
  ops.push([-3, -12, 1, 2, '#1c1722']);
  ops.push([2, -12, 1, 2, '#1c1722']);
  ops.push([-4, -9, 1, 1, '#e9a0a0']);
  ops.push([3, -9, 1, 1, '#d98f8f']);
  ops.push([0, -10, 1, 2, sd]);
  ops.push([-1, -9, 2, 1, shade(s, -44)]);

  // facial hair
  if (look.beard) {
    const b = look.beard;
    const bd = shade(b, -22);
    ops.push([-6, -12, 2, 5, b]);
    ops.push([4, -12, 2, 5, bd]);
    ops.push([-5, -9, 10, 4, b]);
    ops.push([-4, -5, 8, 1, bd]);
    ops.push([-3, -10, 6, 1, bd]);
    ops.push([-2, -8, 4, 1, '#a65a55']);
    ops.push([-4, -7, 3, 1, shade(b, 18)]);
  } else {
    if (look.mustache) ops.push([-3, -9, 6, 1, look.mustache]);
    ops.push([-2, -8, 4, 1, '#a65a55']);
    ops.push([-3, -9, 1, 1, sd]);
    ops.push([2, -9, 1, 1, sd]);
  }

  // glasses (never outlined, so thin rims stay readable)
  if (look.glasses) {
    const g = look.glasses;
    for (const gx of [-5, 1]) {
      ops.push([gx, -13, 4, 1, g, true]);
      ops.push([gx, -10, 4, 1, g, true]);
      ops.push([gx, -12, 1, 2, g, true]);
      ops.push([gx + 3, -12, 1, 2, g, true]);
    }
    ops.push([-1, -12, 2, 1, g, true]);
    ops.push([-6, -12, 1, 1, g, true]);
    ops.push([5, -12, 1, 1, g, true]);
    ops.push([-4, -12, 1, 1, 'rgba(255,255,255,0.0)', true]);
  }
}

function drawTorso(ops: Op[], look: PersonLook, pose: Pose) {
  const outfit = look.outfit;
  const c = look.suit;
  const cd = shade(c, -26);
  const cl = shade(c, 18);
  const trim = look.suitTrim;
  const skin = look.skin;

  if (outfit === 'floral') {
    ops.push([-9, -5, 18, 6, c]);
    ops.push([-8, 1, 16, 3, c]);
    ops.push([-7, 4, 14, 3, cd]);
    ops.push([5, -5, 4, 12, cd]);
    ops.push([-4, -6, 8, 3, skin]); // scoop neckline
    ops.push([-3, -3, 6, 1, shade(skin, -20)]);
    ops.push([-3, -2, 6, 1, '#c8c8d0']); // necklace
    ops.push([-1, -1, 2, 2, '#e8e8f0']);
    const flowers: Array<[number, number]> = [[-7, -2], [-5, 3], [6, -1], [4, 4], [-2, 4], [1, 1], [-8, 5], [7, 6], [-3, 0], [3, 3]];
    for (const [fx, fy] of flowers) {
      ops.push([fx, fy, 1, 1, '#f6f6f2']);
      ops.push([fx - 1, fy + 1, 1, 1, '#dcdce2']);
      ops.push([fx + 1, fy + 1, 1, 1, '#dcdce2']);
    }
    return;
  }

  // jacket body + shading
  ops.push([-9, -5, 18, 6, c]);
  ops.push([-8, 1, 16, 3, c]);
  ops.push([-7, 4, 14, 3, c]);
  ops.push([5, -5, 4, 12, cd]);
  ops.push([-9, -5, 1, 6, cl]);
  ops.push([-7, 6, 14, 1, cd]);

  if (outfit === 'tweed') {
    for (let i = 0; i < 38; i++) {
      const x = -8 + ((i * 7) % 16);
      const y = -4 + ((i * 5) % 11);
      ops.push([x, y, 1, 1, i % 2 ? shade(c, 28) : shade(c, -30)]);
    }
  }

  // shirt V and collar
  ops.push([-3, -5, 6, 3, look.shirt]);
  ops.push([-2, -2, 4, 2, look.shirt]);
  ops.push([-1, 0, 2, 2, look.shirt]);
  ops.push([-4, -6, 2, 2, look.shirt]);
  ops.push([2, -6, 2, 2, shade(look.shirt, -20)]);
  // lapels
  const lw = look.lapel === 'wide' ? 3 : look.lapel === 'narrow' ? 1 : 2;
  ops.push([-4 - lw, -5, lw + 1, 5, trim]);
  ops.push([3, -5, lw + 1, 5, trim]);
  ops.push([-3 - lw + 1, 0, lw, 2, trim]);
  ops.push([3, 0, lw, 2, trim]);

  if (outfit === 'vest' && look.vest) {
    ops.push([-5, -3, 10, 9, look.vest]);
    ops.push([-5, -3, 1, 9, shade(look.vest, 20)]);
    ops.push([-1, -1, 2, 7, look.shirt]);
    for (const y of [1, 3, 5]) ops.push([2, y, 1, 1, '#3a2a06']);
  }

  // tie
  if (look.tie) {
    const t = look.tie;
    const wide = outfit === 'wide70' ? 1 : 0;
    ops.push([-1, -5, 2, 2, shade(t.color, -18)]); // knot
    for (let r = 0; r < 9; r++) {
      let col = t.color;
      if (t.pattern === 'stripe' && r % 2 === 1) col = t.accent;
      const w = r > 5 ? 3 + wide : 2 + wide;
      const x = -1 - (r > 5 ? 1 : 0) - wide;
      ops.push([x, -3 + r, w, 1, col]);
      if (t.pattern === 'dots' && r % 2 === 1) ops.push([x + (r % 4 === 1 ? 0 : 1), -3 + r, 1, 1, t.accent]);
    }
    ops.push([0, -3, 1, 8, shade(t.color, 22)]);
  }

  // pocket square + buttons
  if (look.pocketSquare) {
    ops.push([-8, -1, 3, 1, look.pocketSquare]);
    ops.push([-7, -2, 1, 1, look.pocketSquare]);
  }
  if (look.buttons) {
    ops.push([1, 3, 1, 1, look.buttons]);
    ops.push([1, 5, 1, 1, look.buttons]);
  }

  // accessories on the chest
  if (look.accessory === 'lanyard') {
    ops.push([-3, -5, 1, 4, '#f5c518']);
    ops.push([2, -5, 1, 4, '#f5c518']);
    ops.push([-2, -2, 1, 1, '#f5c518']);
    ops.push([1, -2, 1, 1, '#f5c518']);
    ops.push([-1, -1, 3, 4, '#f4f4f0']);
    ops.push([-1, -1, 3, 1, '#1d7a45']);
  } else if (look.accessory === 'whistle') {
    ops.push([-3, -5, 1, 3, '#9aa0a6']);
    ops.push([2, -5, 1, 3, '#9aa0a6']);
    ops.push([-2, -2, 4, 1, '#9aa0a6']);
    ops.push([-1, -1, 3, 2, '#d7dbde']);
  }
  void pose;
}

/** Draw a staff member / principal. */
export function drawPerson(ctx: CanvasRenderingContext2D, look: PersonLook, o: DrawOpts): void {
  const pose = getPose(o.t, Boolean(o.moving), o.boost ?? 0);
  const ops: Op[] = [];

  drawHairBack(ops, look);
  const isFloral = look.outfit === 'floral';
  const sleeveCol = look.outfit === 'vest' ? look.shirt : look.suit;
  const cuff = look.outfit === 'floral' ? null : look.shirt;
  const baton = look.accessory === 'baton';

  legs(ops, look.pants, '#14151a', pose, look.outfit === 'heritage' ? shade(look.pants, 24) : null);
  drawTorso(ops, look, pose);
  arms(ops, sleeveCol, cuff, look.skin, pose, (x, yHand, left) => {
    if (o.ball && left) {
      ops.push([x - 3, yHand - 5, 6, 4, '#7a3b12']);
      ops.push([x - 3, yHand - 5, 6, 1, '#a1561f']);
      ops.push([x - 1, yHand - 4, 3, 1, '#f5efe0']);
    }
    if (baton && !left) {
      ops.push([x + 3, yHand - 14, 1, 14, '#f4f4f0']);
      ops.push([x + 3, yHand - 15, 1, 1, '#f5c518']);
    }
  });
  drawHead(ops, look);
  void isFloral;
  render(ctx, ops, o, look.glasses);
}

function render(ctx: CanvasRenderingContext2D, ops: Op[], o: DrawOpts, glasses: string | null) {
  const pose = getPose(o.t, Boolean(o.moving), o.boost ?? 0);
  const scale = o.scale ?? 1;
  ctx.save();
  ctx.translate(Math.round(o.cx), Math.round(o.cy + pose.bob * scale));
  if (scale !== 1) ctx.scale(scale, scale);
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;

  if (o.shadow !== false) {
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(-10, 19 - pose.bob, 20, 2);
    ctx.fillRect(-7, 21 - pose.bob, 14, 1);
  }
  if ((o.boost ?? 0) > 0.15) {
    ctx.globalAlpha = Math.min(0.4, (o.boost ?? 0) * 0.45);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-10, -26, 20, 2);
    ctx.fillRect(-7, -30, 14, 2);
    ctx.globalAlpha = o.alpha ?? 1;
  }
  ctx.fillStyle = OUTLINE;
  for (const [x, y, w, h, , skipOutline] of ops) {
    if (skipOutline) continue;
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  }
  for (const [x, y, w, h, c] of ops) {
    if (c === 'rgba(255,255,255,0.0)') continue;
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  }
  void glasses;
  ctx.restore();
}

/** Otto the Saxon: winged-and-horned helmet, big red-gold beard, green tunic, gold cape. */
export function drawOtto(ctx: CanvasRenderingContext2D, o: DrawOpts): void {
  const pose = getPose(o.t, Boolean(o.moving), o.boost ?? 0);
  const ops: Op[] = [];
  const GOLD = '#f5c518';
  const GOLD_D = '#b8890a';
  const GREEN = '#17803d';
  const GREEN_D = '#0e5a2a';
  const GREEN_L = '#2aa458';
  const BEARD = '#c2681f';
  const BEARD_D = '#8f4a12';
  const BEARD_L = '#e08a3a';
  const SKIN = '#f0c3a0';
  const SKIN_D = '#c98f6a';

  // cape behind the body
  ops.push([-11, -5, 22, 15, '#d9a21b']);
  ops.push([-11, -5, 3, 15, '#f0c04a']);
  ops.push([8, -5, 3, 15, '#a97800']);
  for (let x = -10; x < 10; x += 4) ops.push([x, 10, 2, 2, '#a97800']);

  // legs: leather leggings and fur-cuffed boots
  const dl = pose.liftL;
  const dr = pose.liftR;
  const leg = (x0: number, lift: number) => {
    ops.push([x0, 8, 5, 3, '#6b4a2a']);
    ops.push([x0, 11 - lift, 5, 3, '#6b4a2a']);
    ops.push([x0 - 1, 13 - lift, 7, 2, '#efe6cf']); // fur cuff
    ops.push([x0 - 1, 15 - lift, 7, 3, '#3a2412']);
    ops.push([x0, 15 - lift, 3, 1, '#6a4526']);
    ops.push([x0 - 1, 18 - lift, 7, 1, '#1c120a']);
  };
  leg(-6, dl);
  leg(1, dr);

  // tunic, belt, skirt
  ops.push([-9, -5, 18, 7, GREEN]);
  ops.push([-8, 2, 16, 4, GREEN]);
  ops.push([5, -5, 4, 11, GREEN_D]);
  ops.push([-9, -5, 1, 7, GREEN_L]);
  ops.push([-8, 6, 16, 2, '#5b3a1c']);
  ops.push([-2, 6, 4, 2, GOLD]);
  ops.push([-1, 7, 2, 1, GOLD_D]);
  ops.push([-9, 8, 18, 3, GREEN_D]);
  ops.push([-9, 10, 18, 1, GOLD]);
  for (let x = -8; x < 9; x += 4) ops.push([x, 8, 1, 2, GREEN]);
  // gold collar trim + crest
  ops.push([-5, -6, 10, 2, GOLD]);
  ops.push([-3, -4, 6, 1, GOLD_D]);
  ops.push([-3, 1, 6, 5, '#06120c']);
  ops.push([-3, 1, 6, 1, GOLD]);
  ops.push([-3, 1, 1, 5, GOLD]);
  ops.push([2, 1, 1, 5, GOLD]);
  ops.push([-2, 5, 4, 1, GOLD]);
  ops.push([-2, 2, 1, 3, '#f4f4f0']);
  ops.push([0, 2, 1, 3, '#f4f4f0']);
  ops.push([-2, 2, 4, 1, '#f4f4f0']);

  // arms with bracers, hands cheering on a run
  const arm = (x: number, lift: number, right: boolean) => {
    ops.push([x, -4 + lift, 4, 6, right ? GREEN_D : GREEN]);
    ops.push([x, 2 + lift, 4, 3, SKIN]);
    ops.push([x, 3 + lift, 4, 2, '#6a4526']);
    ops.push([x, 3 + lift, 4, 1, GOLD]);
    ops.push([x, 5 + lift, 4, 3, SKIN]);
    ops.push([x, 7 + lift, 4, 1, SKIN_D]);
  };
  arm(-13, pose.armL, false);
  arm(9, pose.armR, true);
  if (o.ball) {
    ops.push([-16, 3 + pose.armL, 6, 4, '#7a3b12']);
    ops.push([-16, 3 + pose.armL, 6, 1, '#a1561f']);
    ops.push([-14, 4 + pose.armL, 3, 1, '#f5efe0']);
  }

  // face
  ops.push([-3, -7, 6, 3, SKIN_D]);
  ops.push([-6, -16, 12, 9, SKIN]);
  ops.push([4, -15, 2, 8, SKIN_D]);
  ops.push([-4, -16, 4, 1, '#f9d9bf']);
  // helmet dome with band
  ops.push([-7, -21, 14, 6, '#c9d0d6']);
  ops.push([-5, -23, 10, 2, '#c9d0d6']);
  ops.push([-3, -24, 6, 1, '#c9d0d6']);
  ops.push([-5, -22, 3, 1, '#f4f7fa']);
  ops.push([-7, -21, 2, 6, '#f4f7fa']);
  ops.push([4, -21, 3, 6, '#8f9aa4']);
  ops.push([-7, -16, 14, 2, GOLD]);
  ops.push([-7, -15, 14, 1, GOLD_D]);
  ops.push([-1, -17, 2, 3, '#34d27a']);
  ops.push([0, -17, 1, 1, '#d6ffe6']);
  // winged sides + horns
  for (const side of [-1, 1]) {
    const bx = side < 0 ? -10 : 8;
    ops.push([bx, -20, 3, 2, GOLD]);
    ops.push([bx + (side < 0 ? -2 : 0), -18, 5, 2, GOLD]);
    ops.push([bx + (side < 0 ? -1 : -1), -16, 4, 2, '#fbe28a']);
    const hx = side < 0 ? -9 : 7;
    ops.push([hx, -21, 3, 3, '#f2e8c9']);
    ops.push([hx + (side < 0 ? -2 : 2), -24, 3, 3, '#f2e8c9']);
    ops.push([hx + (side < 0 ? -3 : 3), -27, 2, 3, '#fff7de']);
  }
  // brows + eyes
  ops.push([-5, -14, 3, 1, BEARD_D]);
  ops.push([1, -14, 3, 1, BEARD_D]);
  ops.push([-4, -12, 2, 2, '#ffffff']);
  ops.push([2, -12, 2, 2, '#ffffff']);
  ops.push([-3, -12, 1, 2, '#1c1722']);
  ops.push([2, -12, 1, 2, '#1c1722']);
  ops.push([0, -10, 1, 2, '#e0907a']);
  ops.push([-1, -9, 2, 1, '#d97a68']);
  // big beard with moustache and gold-banded braids
  ops.push([-6, -11, 3, 7, BEARD]);
  ops.push([3, -11, 3, 7, BEARD_D]);
  ops.push([-5, -9, 10, 7, BEARD]);
  ops.push([-4, -3, 8, 3, BEARD]);
  ops.push([-3, 0, 6, 2, BEARD_D]);
  ops.push([-4, -10, 8, 2, BEARD_L]);
  ops.push([-3, -8, 6, 1, BEARD_D]);
  ops.push([-2, -7, 4, 1, '#a24b3b']);
  ops.push([-1, -6, 2, 1, '#f4c9b8']);
  for (const x of [-4, 2]) {
    ops.push([x, 2, 2, 4, BEARD]);
    ops.push([x, 3, 2, 1, GOLD]);
    ops.push([x, 5, 2, 1, GOLD]);
  }
  ops.push([-4, -6, 2, 1, BEARD_L]);
  ops.push([2, -5, 2, 1, BEARD_L]);

  render(ctx, ops, o, null);
}

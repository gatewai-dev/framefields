import path from "node:path";
import { Layer } from "framefields";
import { chimeSuccess } from "./components/sfx/chime-success.js";
import { clickUi } from "./components/sfx/click-ui.js";
import { glitchBurst } from "./components/sfx/glitch-burst.js";
import { impactDeep } from "./components/sfx/impact-deep.js";
import { impactPunch } from "./components/sfx/impact-punch.js";
import { riserShort } from "./components/sfx/riser-short.js";
import { whooshDown } from "./components/sfx/whoosh-down.js";
import { whooshFast } from "./components/sfx/whoosh-fast.js";
import { CUT, FPS, ROOT } from "./design.js";

interface Sound {
	src: string;
	onset: number;
	duration: number;
}
type Cue = [Sound, number, number];
export function soundEffects() {
	const cues: Cue[] = [
		[clickUi, 2, 0.29],
		[whooshFast, 37, 0.34],
		...Array.from(
			{ length: 6 },
			(_, i): Cue => [impactPunch, CUT.relay + i * 24, i === 0 ? 0.55 : 0.31],
		),
		[riserShort, CUT.tunnel - 44, 0.26],
		[impactDeep, CUT.tunnel, 0.52],
		[whooshFast, 205, 0.26],
		[whooshDown, 231, 0.28],
		[whooshFast, 260, 0.33],
		[glitchBurst, CUT.reeds, 0.19],
		[clickUi, 300, 0.24],
		[clickUi, 324, 0.28],
		[clickUi, 348, 0.33],
		[whooshDown, CUT.stack - 8, 0.43],
		[impactPunch, CUT.stack, 0.53],
		[impactPunch, 408, 0.21],
		[impactPunch, 444, 0.29],
		[riserShort, CUT.optics - 47, 0.26],
		[glitchBurst, CUT.optics, 0.19],
		[chimeSuccess, CUT.optics + 12, 0.22],
		[whooshFast, CUT.wheel - 9, 0.4],
		[impactDeep, CUT.wheel, 0.53],
		[riserShort, CUT.title - 51, 0.46],
		[impactDeep, CUT.title, 0.55],
		[chimeSuccess, CUT.title + 10, 0.25],
	];
	return cues.map(([s, frame, volume], i) =>
		Layer.audio(path.resolve(ROOT, s.src), {
			id: `library-sfx-${i}`,
			startFrame: Math.max(0, frame - Math.round(s.onset * FPS)),
			durationFrames: Math.ceil(s.duration * FPS),
			volume,
		}),
	);
}

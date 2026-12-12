import path from "node:path";
import { FontManager, Layer, LayerAnimation } from "framefields";

export const ROOT = path.resolve(import.meta.dirname, "..");
export const asset = (name: string) => path.join(ROOT, "assets", name);
export const W = 1920,
	H = 1080,
	FPS = 30,
	DURATION = 750,
	BEAT = 12;
export const CUT = {
	relay: 48,
	tunnel: 180,
	reeds: 276,
	stack: 372,
	optics: 480,
	wheel: 564,
	title: 672,
} as const;
export const A = LayerAnimation;
export const absolute = { position: "absolute" } as const;

export async function registerFonts() {
	await FontManager.register({
		family: "Geist",
		source: path.resolve(ROOT, "../../assets/fonts/Geist.ttf"),
	});
}

export function title(
	text: string,
	startFrame: number,
	durationFrames: number,
	size: number,
) {
	return Layer.text(text, {
		...absolute,
		x: 0,
		y: (H - size * 1.2) / 2,
		width: W,
		height: size * 1.5,
		align: "center",
		fontFamily: "Geist",
		fontSize: size,
		fontWeight: 560,
		letterSpacing: -size * 0.035,
		fill: "#F9F6FF",
		startFrame,
		durationFrames,
	});
}
